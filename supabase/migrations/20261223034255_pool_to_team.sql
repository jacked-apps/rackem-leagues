-- ============================================================================
-- Onboarding 2.6 (Ed 2026-12-22): Pool to team. The operator's Player Pool
-- screen gets "Put on a team" (and a Message button) on each person, so a
-- player who came in through the pool link can be placed without leaving it.
-- ============================================================================
--
-- 1. get_org_teams_for_placement(organization): the teams a pool member can
--    be put on: in this organization's leagues, in a season that hasn't
--    finished (upcoming, scheduled or active), and still playing (not a
--    bye, withdrawn or forfeited). With how full each is
--    (player_count of roster_size) so the operator can see it in the picker.
--    Staff of the organization only; anyone else gets [].
--
-- 2. add_pool_member_to_team(team, member): adds them to the roster, the same
--    insert approving a join request does (active, not captain, no roster
--    limit, matching that path). Refuses with a reason the screen explains:
--      not_staff      - caller isn't staff of the team's organization
--      not_open       - the team is a bye / withdrawn / forfeited, or its season is over
--      already_on_team
--      not_in_pool    - the person isn't in this organization's Player Pool
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_org_teams_for_placement(p_organization_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor uuid;
BEGIN
  SELECT id INTO v_actor FROM members WHERE user_id = auth.uid() LIMIT 1;
  IF v_actor IS NULL OR NOT EXISTS (
    SELECT 1 FROM organization_staff os
     WHERE os.organization_id = p_organization_id AND os.member_id = v_actor
  ) THEN
    RETURN '[]'::jsonb;
  END IF;

  RETURN COALESCE((
    SELECT jsonb_agg(
             jsonb_build_object(
               'team_id', t.id,
               'team_name', t.team_name,
               'league_name', league_display_name(l.id),
               'player_count', (SELECT count(*) FROM team_players tp WHERE tp.team_id = t.id),
               'roster_size', t.roster_size
             )
             ORDER BY league_display_name(l.id), t.team_name
           )
      FROM teams t
      JOIN leagues l ON l.id = t.league_id
      JOIN seasons s ON s.id = t.season_id
     WHERE l.organization_id = p_organization_id
       AND s.status IN ('upcoming', 'scheduled', 'active')
       AND COALESCE(t.status, 'active') = 'active'
  ), '[]'::jsonb);
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_org_teams_for_placement(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.add_pool_member_to_team(p_team_id uuid, p_member_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor  uuid;
  v_org    uuid;
  v_season uuid;
  v_open   boolean;
BEGIN
  SELECT id INTO v_actor FROM members WHERE user_id = auth.uid() LIMIT 1;

  SELECT l.organization_id, t.season_id,
         (s.status IN ('upcoming', 'scheduled', 'active') AND COALESCE(t.status, 'active') = 'active')
    INTO v_org, v_season, v_open
    FROM teams t
    JOIN leagues l ON l.id = t.league_id
    JOIN seasons s ON s.id = t.season_id
   WHERE t.id = p_team_id;

  IF v_actor IS NULL OR v_org IS NULL OR NOT EXISTS (
    SELECT 1 FROM organization_staff os WHERE os.organization_id = v_org AND os.member_id = v_actor
  ) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_staff');
  END IF;

  IF NOT v_open THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_open');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM player_pool_members pm
      JOIN player_pools p ON p.id = pm.pool_id
     WHERE p.owner_organization_id = v_org AND p.pool_type = 'organization'
       AND pm.member_id = p_member_id
  ) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_in_pool');
  END IF;

  IF EXISTS (SELECT 1 FROM team_players WHERE team_id = p_team_id AND member_id = p_member_id) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'already_on_team');
  END IF;

  INSERT INTO team_players (team_id, member_id, season_id, status, is_captain)
  VALUES (p_team_id, p_member_id, v_season, 'active', false);

  RETURN jsonb_build_object('ok', true, 'reason', 'added');
END;
$$;

GRANT EXECUTE ON FUNCTION public.add_pool_member_to_team(uuid, uuid) TO authenticated;

COMMENT ON FUNCTION public.get_org_teams_for_placement(uuid) IS
  'Onboarding 2.6: teams (season not finished, team still playing) in an organization a Player Pool member can be put on, with player_count / roster_size. Staff only.';
COMMENT ON FUNCTION public.add_pool_member_to_team(uuid, uuid) IS
  'Onboarding 2.6: staff put a Player Pool member on a team (active, not captain). Refuses not_staff / not_open / not_in_pool / already_on_team.';
