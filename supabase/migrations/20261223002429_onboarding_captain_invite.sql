-- ============================================================================
-- Onboarding 2.3 (Ed 2026-12-22): a captain's personal link claims their spot.
-- ============================================================================
--
-- The LO's "Captains to onboard" list (OnboardingAttentionCard) gets an
-- Invite button per captain: the same email invite players get. Its link is
-- tied to the captain's email (claim-placeholder checks it), and joining
-- through it merges the captain placeholder into their account, which makes
-- them the captain (merge_placeholder_into_member_v2 rewrites
-- teams.captain_id). No ask-and-approve, no duplicate.
--
-- This adds captain_id and captain_email to each row so the button can open
-- the invite for that captain. Copied from the newest definition
-- (20260818000000_onboarding_full_captain_name.sql); only the two keys are new.
-- ============================================================================

CREATE OR REPLACE FUNCTION "public"."get_league_teams_for_onboarding"("p_league_id" "uuid")
RETURNS "jsonb"
LANGUAGE "plpgsql"
STABLE
SECURITY DEFINER
SET "search_path" = "public"
AS $$
DECLARE
  v_user  uuid := auth.uid();
  v_actor uuid;
  v_org   uuid;
BEGIN
  IF v_user IS NULL THEN
    RETURN '[]'::jsonb;
  END IF;

  SELECT id INTO v_actor FROM members WHERE user_id = v_user LIMIT 1;
  IF v_actor IS NULL THEN
    RETURN '[]'::jsonb;
  END IF;

  -- Resolve the league's org, then gate on org-staff membership.
  SELECT organization_id INTO v_org FROM leagues WHERE id = p_league_id;
  IF v_org IS NULL THEN
    RETURN '[]'::jsonb;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM organization_staff os
     WHERE os.organization_id = v_org AND os.member_id = v_actor
  ) THEN
    RETURN '[]'::jsonb;
  END IF;

  RETURN COALESCE((
    SELECT jsonb_agg(
             jsonb_build_object(
               'team_id', t.id,
               'team_name', t.team_name,
               -- Full first + last name for LO identification (was nickname-first
               -- member_display_name). Fall back to the display name, then 'Player'.
               'captain_name', COALESCE(
                 NULLIF(trim(concat_ws(' ', m.first_name, m.last_name)), ''),
                 member_display_name(t.captain_id),
                 'Player'
               ),
               'join_token', t.join_token,
               -- Onboarding 2.3: the LO invites the captain by email from this list
               -- (one tap from the email; joining makes them captain, no approval).
               'captain_id', t.captain_id,
               'captain_email', m.email
             )
             ORDER BY t.team_name
           )
      FROM teams t
      JOIN members m ON m.id = t.captain_id
     WHERE t.league_id = p_league_id
       AND t.status <> 'bye'
       AND m.user_id IS NULL
  ), '[]'::jsonb);
END;
$$;

GRANT EXECUTE ON FUNCTION "public"."get_league_teams_for_onboarding"("uuid") TO "authenticated";
