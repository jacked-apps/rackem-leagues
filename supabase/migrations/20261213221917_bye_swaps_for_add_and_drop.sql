-- ============================================================================
-- BYE swaps for adding and dropping a team (Ed, 2026-12-13)
-- ============================================================================
--
-- A schedule has an even number of spots: the real teams, plus a BYE when the
-- count is odd. When an add or a drop leaves the number of spots the same,
-- the schedule (who plays whom, which week) does not change; the team just
-- swaps places with the BYE. Scenarios (docs/list/2026-11-21-gated-odd-league-drop.md):
--
--   A. Drop from an even league before any game is played (8 -> 7):
--      drop_team_to_bye_preseason. The team row itself becomes the BYE:
--      captain, players, name and home venue removed; its lineups emptied;
--      its join links and pending join requests removed.
--
--   D. Add to an odd league before play (7 + BYE -> 8), and
--   H. the same after play has started. Manage Teams already fills the BYE
--      in place ("Fill": the editor gives the BYE row a name, captain,
--      players and venue and makes it active). Before that save, the league
--      operator ticks which past bye weeks to allow as makeups (Ed
--      2026-12-14). finish_bye_fill does the rest: the ticked weeks go back
--      to unplayed (the new team plays the team that had the night off); the
--      unticked ones stand (the opponent keeps the win, the new team carries
--      the loss); its upcoming home matches get its venue; tables re-dealt.
--
-- Not mirror images on purpose: a team that has played can't simply become
-- the BYE (drop_team_mid_season keeps it, withdrawn, and adds a new BYE),
-- but a BYE can simply be replaced by a team.
--
-- "Played" = a match with a winner or a status past scheduled, the same test
-- the app uses (src/operator/team-management/preSeasonSchedule.ts).
-- ============================================================================

-- ---------------------------------------------------------------------------
-- A. Pre-season drop from an even league: the team becomes the BYE.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.drop_team_to_bye_preseason(p_team_id uuid, p_season_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_status text;
  v_season uuid;
  v_weeks uuid[];
BEGIN
  SELECT status, season_id INTO v_status, v_season FROM teams WHERE id = p_team_id;
  IF v_status IS NULL OR v_season IS DISTINCT FROM p_season_id THEN
    RAISE EXCEPTION 'Team not found in this season';
  END IF;
  IF v_status <> 'active' THEN
    RAISE EXCEPTION 'Only an active team can be dropped (status: %)', v_status;
  END IF;
  -- A league that already has a BYE has an odd count: dropping changes the
  -- number of spots, so the schedule must be rebuilt instead (scenario C).
  IF EXISTS (SELECT 1 FROM teams WHERE season_id = p_season_id AND status = 'bye') THEN
    RAISE EXCEPTION 'This season already has a BYE; rebuild the schedule instead';
  END IF;
  IF EXISTS (
    SELECT 1 FROM matches
    WHERE season_id = p_season_id
      AND (winner_team_id IS NOT NULL
           OR status IN ('in_progress', 'awaiting_verification', 'completed', 'forfeited'))
  ) THEN
    RAISE EXCEPTION 'Games have been played this season; use the mid-season drop';
  END IF;

  -- The row becomes the canonical BYE (no captain, no players, no venue).
  UPDATE teams
  SET status = 'bye', captain_id = NULL, team_name = 'BYE', home_venue_id = NULL
  WHERE id = p_team_id;
  DELETE FROM team_players WHERE team_id = p_team_id;
  -- Nobody should join the BYE through an old link.
  DELETE FROM invite_tokens WHERE team_id = p_team_id;
  DELETE FROM team_join_requests WHERE team_id = p_team_id;

  -- Its lineups (one per match, made with the schedule) lose any players
  -- entered early. Handicap columns 1-3 are NOT NULL, so they go to 0.
  UPDATE match_lineups
  SET player1_id = NULL, player1_handicap = 0,
      player2_id = NULL, player2_handicap = 0,
      player3_id = NULL, player3_handicap = 0,
      player4_id = NULL, player4_handicap = NULL,
      player5_id = NULL, player5_handicap = NULL,
      locked = false, locked_at = NULL,
      swap_position = NULL, swap_new_player_id = NULL, swap_new_player_handicap = NULL,
      swap_requested_at = NULL, swap_requested_by_member_id = NULL
  WHERE team_id = p_team_id;

  -- Its matches are bye weeks now and need no table: re-deal each week
  -- (assign_tables_for_week skips BYE matches).
  SELECT array_agg(DISTINCT season_week_id) INTO v_weeks
  FROM matches WHERE home_team_id = p_team_id OR away_team_id = p_team_id;
  PERFORM assign_tables_for_week(w) FROM unnest(coalesce(v_weeks, '{}')) AS w;
END;
$$;

COMMENT ON FUNCTION public.drop_team_to_bye_preseason(uuid, uuid) IS
'Scenario A (Ed 2026-12-13): before any game, dropping a team from an even league turns that team row into the BYE (captain, players, name, venue, join links removed; lineups emptied; tables re-dealt). The schedule does not change.';

-- ---------------------------------------------------------------------------
-- D + H. Finish filling a BYE: the row is now a real team; fix its matches.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.finish_bye_fill(p_team_id uuid, p_makeup_match_ids uuid[])
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_status text;
  v_captain uuid;
  v_venue uuid;
  v_weeks uuid[];
  v_reset integer;
BEGIN
  SELECT status, captain_id, home_venue_id INTO v_status, v_captain, v_venue
  FROM teams WHERE id = p_team_id;
  IF v_status IS NULL THEN
    RAISE EXCEPTION 'Team not found';
  END IF;
  IF v_status <> 'active' THEN
    RAISE EXCEPTION 'Fill the BYE first (status: %)', v_status;
  END IF;
  -- The nightly sweep settles a past match when exactly one side has no
  -- captain. Without one, the reset past weeks would be re-settled overnight.
  IF v_captain IS NULL THEN
    RAISE EXCEPTION 'Give the team a captain first';
  END IF;

  -- The past bye weeks the operator ticked go back to unplayed: a makeup for
  -- the new team against the team that had the night off. Unticked ones
  -- stand. Only this team's settled, game-free matches: a bye week never has
  -- games, so a real result is never wiped, whatever ids are passed.
  UPDATE matches m
  SET status = 'scheduled', winner_team_id = NULL, match_result = NULL,
      started_at = NULL, completed_at = NULL,
      home_games_won = 0, away_games_won = 0,
      home_points_earned = 0, away_points_earned = 0,
      results_confirmed_by_home = false, results_confirmed_by_away = false,
      home_team_verified_by = NULL, away_team_verified_by = NULL
  WHERE m.id = ANY(coalesce(p_makeup_match_ids, '{}'))
    AND (m.home_team_id = p_team_id OR m.away_team_id = p_team_id)
    AND (m.winner_team_id IS NOT NULL OR m.status <> 'scheduled')
    AND NOT EXISTS (SELECT 1 FROM match_games g WHERE g.match_id = m.id);
  GET DIAGNOSTICS v_reset = ROW_COUNT;

  -- Its unplayed home matches are played at its venue. The teams venue
  -- trigger already moved the scheduled ones when Fill saved the venue; the
  -- weeks just reopened above were settled then, so it skipped them. Weeks
  -- that stand keep their history.
  UPDATE matches SET scheduled_venue_id = v_venue
  WHERE home_team_id = p_team_id AND status = 'scheduled';

  -- Those matches need tables now (they were skipped as bye weeks).
  SELECT array_agg(DISTINCT season_week_id) INTO v_weeks
  FROM matches WHERE home_team_id = p_team_id OR away_team_id = p_team_id;
  PERFORM assign_tables_for_week(w) FROM unnest(coalesce(v_weeks, '{}')) AS w;
  RETURN v_reset;
END;
$$;

COMMENT ON FUNCTION public.finish_bye_fill(uuid, uuid[]) IS
'Scenarios D + H (Ed 2026-12-13/14): after Manage Teams fills the BYE in place (name, captain, players, venue, active), reopen the past bye weeks the operator ticked as makeups (only this team''s settled, game-free matches; unticked weeks stand), give its unplayed home matches its venue, and re-deal tables. Schedule unchanged. Returns how many weeks were reopened.';

GRANT EXECUTE ON FUNCTION public.drop_team_to_bye_preseason(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.finish_bye_fill(uuid, uuid[]) TO authenticated;
