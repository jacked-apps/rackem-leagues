-- ============================================================================
-- Onboarding 2.4 (Ed 2026-12-22): match a joiner to their spot automatically.
-- ============================================================================
--
-- When someone asks to join a team that already has them as a placeholder
-- (the operator typed their name in before they had an account), approving
-- with plain "Add" creates a duplicate (the Robert Lipham case). The request
-- card now picks the matching open spot for the approver.
--
-- join_request_suggested_spot(request) returns at most one open spot (a
-- roster member or the captain, with no account yet), in this order:
--   'chosen' - the spot the player picked when they asked
--   'email'  - a spot whose saved email is the player's email
--   'name'   - the ONLY spot with the player's first and last name
--              (two spots with the same name suggest nothing: a guess
--              could merge the wrong person)
--
-- get_join_requests_for_approver() gains suggested_member_id,
-- suggested_reason and suggested_name from it. Copied from the newest definition
-- (20260612000000_approve_surface_roster.sql); only the three keys and the
-- LATERAL join are new.
-- ============================================================================

CREATE OR REPLACE FUNCTION "public"."join_request_suggested_spot"("p_request_id" "uuid")
RETURNS TABLE ("member_id" "uuid", "reason" "text")
LANGUAGE "sql"
STABLE
SECURITY DEFINER
SET "search_path" = "public"
AS $$
  WITH jr AS (
    SELECT r.team_id, r.claimed_member_id, r.requested_member_id, r.requested_by_user_id
      FROM team_join_requests r WHERE r.id = p_request_id
  ),
  joiner AS (
    SELECT lower(trim(m.first_name)) AS first_name,
           lower(trim(m.last_name))  AS last_name,
           lower(trim(COALESCE(m.email, u.email))) AS email
      FROM jr
      LEFT JOIN members m ON m.id = jr.requested_member_id
      LEFT JOIN auth.users u ON u.id = jr.requested_by_user_id
  ),
  open_spots AS (
    SELECT m.id, lower(trim(m.first_name)) AS first_name, lower(trim(m.last_name)) AS last_name,
           lower(trim(m.email)) AS email
      FROM members m
     WHERE m.user_id IS NULL
       AND m.id IN (
         SELECT tp.member_id FROM team_players tp, jr WHERE tp.team_id = jr.team_id
         UNION
         SELECT t.captain_id FROM teams t, jr WHERE t.id = jr.team_id
       )
  ),
  candidates AS (
    SELECT os.id, 'chosen'::text AS reason, 1 AS rank
      FROM open_spots os, jr WHERE os.id = jr.claimed_member_id
    UNION ALL
    SELECT os.id, 'email', 2
      FROM open_spots os, joiner j
     WHERE j.email <> '' AND os.email = j.email
    UNION ALL
    SELECT os.id, 'name', 3
      FROM open_spots os, joiner j
     WHERE j.first_name <> '' AND j.last_name <> ''
       AND os.first_name = j.first_name AND os.last_name = j.last_name
       AND (SELECT count(*) FROM open_spots o2
             WHERE o2.first_name = j.first_name AND o2.last_name = j.last_name) = 1
  )
  SELECT id, reason FROM candidates ORDER BY rank, id LIMIT 1;
$$;

REVOKE ALL ON FUNCTION "public"."join_request_suggested_spot"("uuid") FROM PUBLIC;
GRANT EXECUTE ON FUNCTION "public"."join_request_suggested_spot"("uuid") TO "service_role";

COMMENT ON FUNCTION "public"."join_request_suggested_spot"("uuid") IS
  'Onboarding 2.4: the open spot (no account yet) a join request most likely fills: the spot they chose, else same email, else the only same-name spot. Feeds get_join_requests_for_approver.';

CREATE OR REPLACE FUNCTION "public"."get_join_requests_for_approver"()
RETURNS "jsonb"
LANGUAGE "plpgsql"
STABLE
SECURITY DEFINER
SET "search_path" = "public"
AS $$
DECLARE
  v_user  uuid := auth.uid();
  v_actor uuid;
BEGIN
  IF v_user IS NULL THEN
    RETURN '[]'::jsonb;
  END IF;

  SELECT id INTO v_actor FROM members WHERE user_id = v_user LIMIT 1;
  IF v_actor IS NULL THEN
    RETURN '[]'::jsonb;
  END IF;

  RETURN COALESCE((
    SELECT jsonb_agg(
             jsonb_build_object(
               'request_id', jr.id,
               'team_id', t.id,
               'team_name', t.team_name,
               'league_id', t.league_id,
               'league_name', league_display_name(t.league_id),
               'requester_member_id', jr.requested_member_id,
               'requester_name', member_display_name(jr.requested_member_id),
               'claimed_member_id', jr.claimed_member_id,
               'claimed_name', member_display_name(jr.claimed_member_id),
               -- Captain summary: the name always resolves (a team can't exist
               -- without a captain); captain_is_placeholder is true while that
               -- captain has no user account yet — the "seat the captain" signal.
               'captain_name', member_display_name(t.captain_id),
               'captain_is_placeholder', EXISTS (
                 SELECT 1 FROM members mc
                  WHERE mc.id = t.captain_id AND mc.user_id IS NULL
               ),
               'has_open_placeholders', EXISTS (
                 SELECT 1 FROM team_players tp2
                   JOIN members m2 ON m2.id = tp2.member_id
                  WHERE tp2.team_id = t.id AND m2.user_id IS NULL
               ),
               -- Onboarding 2.4: the open spot this player most likely is.
               'suggested_member_id', sug.member_id,
               'suggested_reason', sug.reason,
               'suggested_name', member_display_name(sug.member_id),
               'created_at', jr.created_at
             )
             ORDER BY jr.created_at
           )
      FROM team_join_requests jr
      JOIN teams t ON t.id = jr.team_id
      JOIN leagues l ON l.id = t.league_id
      LEFT JOIN LATERAL join_request_suggested_spot(jr.id) sug ON true
     WHERE jr.status = 'pending'
       AND jr.expires_at > now()
       AND (
         t.captain_id = v_actor
         OR EXISTS (
           SELECT 1 FROM organization_staff os
            WHERE os.organization_id = l.organization_id
              AND os.member_id = v_actor
         )
       )
  ), '[]'::jsonb);
END;
$$;
