-- ============================================================================
-- Onboarding 2.7 (Ed 2026-12-22): "which teams is this player on?" With 14
-- teams Ed put Robert Lipham on a team, couldn't find him again, and made a
-- duplicate. Tapping any player's name now lists the teams they're on this
-- season, by league.
--
-- get_player_current_teams(member): their teams in a season that hasn't
-- finished (upcoming, scheduled or active) and still playing (not a bye,
-- withdrawn or forfeited), with the league's name. Rosters are already
-- visible to any signed-in user on team pages, so this shows nothing new;
-- it's for signed-in callers only.
--
-- (The operator's search half already exists: Manage Players searches every
-- player in the organization and lists their teams.)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_player_current_teams(p_member_id uuid)
RETURNS TABLE (team_id uuid, team_name text, league_name text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT t.id, t.team_name::text, league_display_name(l.id)::text
    FROM team_players tp
    JOIN teams t ON t.id = tp.team_id
    JOIN seasons s ON s.id = t.season_id
    JOIN leagues l ON l.id = t.league_id
   WHERE tp.member_id = p_member_id
     AND auth.uid() IS NOT NULL
     AND s.status IN ('upcoming', 'scheduled', 'active')
     AND COALESCE(t.status, 'active') = 'active'
   ORDER BY league_display_name(l.id), t.team_name;
$$;

REVOKE ALL ON FUNCTION public.get_player_current_teams(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_player_current_teams(uuid) TO authenticated;

COMMENT ON FUNCTION public.get_player_current_teams(uuid) IS
  'Onboarding 2.7: the teams a player is on in seasons that have not finished (team still playing), with league name. Signed-in callers.';
