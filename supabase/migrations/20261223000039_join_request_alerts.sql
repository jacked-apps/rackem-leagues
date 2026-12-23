-- ============================================================================
-- Join request alerts (onboarding overhaul 2.2, Ed 2026-12-22)
-- ============================================================================
--
-- When someone asks to join a team, the people who can approve it hear about
-- it right away: the request arrives as a direct message FROM the player, so
--   * it rides the existing message push (DMs push; see
--     20260818000002_message_push_dispatch_trigger.sql), and
--   * the approver can simply reply to ask a question first.
-- The app pins that conversation and labels it "Join request" while the
-- request is pending (computed from the pending requests, nothing stored).
--
-- Who is told (join_request_alert_recipients):
--   * the team's captain, when the captain has an account;
--   * otherwise the league operator's staff, since nobody on the team can
--     approve it yet.
-- Ed: "if a captain is adding folks to a team the LO really doesn't need to
-- know, however we may have a setting that the LO wants that control." That
-- future org setting ("tell staff about every request") is one more branch
-- in join_request_alert_recipients; nothing else changes.
--
-- No alert goes between two people where either blocked the other (the
-- request is still filed). A failed alert never fails the request: each
-- message is sent in its own block and errors are only logged.
-- ============================================================================

-- Who gets told about a new request for this team (members.id).
CREATE OR REPLACE FUNCTION public.join_request_alert_recipients(p_team_id uuid)
RETURNS TABLE (member_id uuid)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH team AS (
    SELECT t.captain_id, l.organization_id
      FROM teams t
      JOIN leagues l ON l.id = t.league_id
     WHERE t.id = p_team_id
  ),
  captain_with_account AS (
    SELECT m.id
      FROM team
      JOIN members m ON m.id = team.captain_id
     WHERE m.user_id IS NOT NULL
  )
  SELECT id FROM captain_with_account
  UNION
  -- Staff only when the captain can't approve it (no account yet).
  SELECT os.member_id
    FROM team
    JOIN organization_staff os ON os.organization_id = team.organization_id
    JOIN members m ON m.id = os.member_id
   WHERE m.user_id IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM captain_with_account);
$$;

COMMENT ON FUNCTION public.join_request_alert_recipients(uuid) IS
  'Who is told about a new join request: the captain (with an account), else the org staff. Onboarding 2.2.';

-- Sends the alert DMs for a new pending request.
CREATE OR REPLACE FUNCTION public.notify_join_request()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_team_name text;
  v_league_id uuid;
  v_captain_has_account boolean;
  v_as text := '';
  v_text text;
  v_conversation uuid;
  r record;
BEGIN
  -- Only a new pending request from someone with a profile can send a DM.
  IF NEW.status <> 'pending' OR NEW.requested_member_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT t.team_name, t.league_id,
         EXISTS (SELECT 1 FROM members mc WHERE mc.id = t.captain_id AND mc.user_id IS NOT NULL)
    INTO v_team_name, v_league_id, v_captain_has_account
    FROM teams t
   WHERE t.id = NEW.team_id;

  -- A claim ("that placeholder is me") says which spot.
  IF NEW.claimed_member_id IS NOT NULL THEN
    v_as := ' as ' || member_display_name(NEW.claimed_member_id);
  END IF;

  IF v_captain_has_account THEN
    v_text := 'Hi! I just asked to join ' || v_team_name || v_as
           || '. You can approve or decline me on My Teams, under Join requests.';
  ELSE
    v_text := 'Hi! I just asked to join ' || v_team_name || v_as
           || ' (' || COALESCE(league_display_name(v_league_id), 'your league') || ').'
           || ' The captain doesn''t have an account yet, so it''s up to you:'
           || ' approve or decline me under Join requests.';
  END IF;

  FOR r IN
    SELECT a.member_id FROM join_request_alert_recipients(NEW.team_id) a
     WHERE a.member_id <> NEW.requested_member_id
       -- No message between people where either blocked the other. The
       -- request is still filed; it shows under Join requests as usual.
       AND NOT EXISTS (
         SELECT 1 FROM blocked_users b
          WHERE (b.blocker_id = a.member_id AND b.blocked_id = NEW.requested_member_id)
             OR (b.blocker_id = NEW.requested_member_id AND b.blocked_id = a.member_id)
       )
  LOOP
    BEGIN
      v_conversation := create_dm_conversation(NEW.requested_member_id, r.member_id);
      INSERT INTO messages (conversation_id, sender_id, content)
      VALUES (v_conversation, NEW.requested_member_id, v_text);
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'join request alert to % failed: %', r.member_id, SQLERRM;
    END;
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS team_join_requests_notify ON public.team_join_requests;
CREATE TRIGGER team_join_requests_notify
AFTER INSERT ON public.team_join_requests
FOR EACH ROW EXECUTE FUNCTION public.notify_join_request();

-- Internal: called by the trigger, and by tests.
REVOKE ALL ON FUNCTION public.notify_join_request() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.join_request_alert_recipients(uuid) TO authenticated, service_role;
