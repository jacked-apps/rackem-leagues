-- ============================================================================
-- Joining a team by link: the request follows the sign-up (Ed 2026-12-27)
-- ============================================================================
--
-- Ed's at-the-venue flow: the captain shows the team's QR, the player scans it,
-- asks to join, the captain approves. Testing it on staging, a brand-new player
-- signed up from the team link, the sign-in email's button dropped them on the
-- front page, and the request was never sent. Following the captain's link IS
-- the ask, so:
--
--   1. When someone signs up from a team link, the app stores that link's
--      token in their new account's metadata (`join_token`, set by
--      requestEmailCode). When they finish their profile (the members row is
--      created), this trigger files the join request for them, wherever the
--      browser ended up. A failure here never blocks the profile.
--   2. get_my_join_requests(): the caller's waiting requests, and recent
--      turned-down ones they haven't dismissed, for the "Waiting for approval"
--      card on My Teams.
--   3. cancel_my_join_request(id): the player takes back a waiting request.
--
-- Dismissing a turned-down card reuses acknowledge_join_request (own request,
-- any status).
-- ============================================================================

-- 1. File the request when the profile is created --------------------------

CREATE OR REPLACE FUNCTION "public"."file_join_request_from_signup"()
RETURNS "trigger"
LANGUAGE "plpgsql"
SECURITY DEFINER
SET "search_path" = "public"
AS $$
DECLARE
  v_token text;
BEGIN
  -- Only a person creating their OWN profile (not staff making a placeholder).
  IF NEW.user_id IS NULL OR NEW.user_id IS DISTINCT FROM auth.uid() THEN
    RETURN NEW;
  END IF;

  SELECT u.raw_user_meta_data ->> 'join_token' INTO v_token
    FROM auth.users u
   WHERE u.id = NEW.user_id;
  IF v_token IS NULL OR v_token !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    RETURN NEW;
  END IF;

  -- Same path as tapping "Ask to join": request_team_join checks the token,
  -- the roster, duplicates, and fires the captain's alert. Its "no" answers
  -- (invalid link, team full) are simply not filed; the player can still open
  -- the link themselves.
  BEGIN
    PERFORM request_team_join(v_token::uuid, NULL);
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'file_join_request_from_signup: % (member %)', SQLERRM, NEW.id;
  END;
  RETURN NEW;
END;
$$;

COMMENT ON FUNCTION "public"."file_join_request_from_signup"() IS
  'After a person creates their own profile: if they signed up from a team join link (auth metadata join_token), file the join request for them. Never blocks the profile. Ed 2026-12-27.';

DROP TRIGGER IF EXISTS "members_file_join_request_from_signup" ON "public"."members";
CREATE TRIGGER "members_file_join_request_from_signup"
AFTER INSERT ON "public"."members"
FOR EACH ROW EXECUTE FUNCTION "public"."file_join_request_from_signup"();

-- 2. The caller's own requests ---------------------------------------------

CREATE OR REPLACE FUNCTION "public"."get_my_join_requests"()
RETURNS "jsonb"
LANGUAGE "plpgsql"
STABLE
SECURITY DEFINER
SET "search_path" = "public"
AS $$
DECLARE
  v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL THEN
    RETURN '[]'::jsonb;
  END IF;

  RETURN COALESCE((
    SELECT jsonb_agg(
             jsonb_build_object(
               'request_id', jr.id,
               'status', jr.status,
               'created_at', jr.created_at,
               'team_id', t.id,
               'team_name', t.team_name,
               'league_name', league_display_name(t.league_id),
               'captain_member_id', t.captain_id,
               'captain_name', member_display_name(t.captain_id),
               'captain_has_account', EXISTS (
                 SELECT 1 FROM members c WHERE c.id = t.captain_id AND c.user_id IS NOT NULL
               )
             )
             ORDER BY jr.created_at DESC
           )
      FROM team_join_requests jr
      JOIN teams t ON t.id = jr.team_id
     WHERE jr.requested_by_user_id = v_user
       AND (
         (jr.status = 'pending' AND jr.expires_at > now())
         OR (jr.status = 'rejected' AND jr.acknowledged_at IS NULL
             AND jr.resolved_at > now() - interval '14 days')
       )
  ), '[]'::jsonb);
END;
$$;

REVOKE ALL ON FUNCTION "public"."get_my_join_requests"() FROM PUBLIC, "anon";
GRANT EXECUTE ON FUNCTION "public"."get_my_join_requests"() TO "authenticated";

COMMENT ON FUNCTION "public"."get_my_join_requests"() IS
  'The caller''s waiting join requests and undismissed turned-down ones (last 14 days), for the Waiting for approval card on My Teams. Ed 2026-12-27.';

-- 3. Take back a waiting request ------------------------------------------

CREATE OR REPLACE FUNCTION "public"."cancel_my_join_request"("p_request_id" "uuid")
RETURNS "jsonb"
LANGUAGE "plpgsql"
SECURITY DEFINER
SET "search_path" = "public"
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_count int;
BEGIN
  IF v_user IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_authenticated');
  END IF;

  UPDATE team_join_requests
     SET status = 'cancelled', resolved_at = now()
   WHERE id = p_request_id
     AND requested_by_user_id = v_user
     AND status = 'pending';

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN jsonb_build_object('ok', v_count > 0, 'reason', CASE WHEN v_count > 0 THEN NULL ELSE 'not_pending' END);
END;
$$;

REVOKE ALL ON FUNCTION "public"."cancel_my_join_request"("uuid") FROM PUBLIC, "anon";
GRANT EXECUTE ON FUNCTION "public"."cancel_my_join_request"("uuid") TO "authenticated";

COMMENT ON FUNCTION "public"."cancel_my_join_request"("uuid") IS
  'The caller takes back their own waiting join request. Ed 2026-12-27.';
