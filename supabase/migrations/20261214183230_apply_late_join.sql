-- ============================================================================
-- apply_late_join: a team joins an EVEN league after play has started
-- (scenario F, Ed 2026-12-13; docs/list/2026-11-21-gated-odd-league-drop.md)
-- ============================================================================
--
-- The new team makes the count odd, so a BYE is created (two new spots). The
-- app plans the change (src/operator/team-management/planLateJoin.ts); this
-- applies it in one transaction:
--
--   1. a new BYE team row
--   2. weeks already under way: "new team vs BYE" recorded as forfeited with
--      NO winner and NO points. Standings only count completed matches and
--      the nightly sweep only settles scheduled ones, so these weeks are
--      neither a win nor a loss for anyone (no free wins for a late team).
--   3. each remaining week: one match is split. The new team takes the
--      sitter's place (_odd_drop_rewrite_match: the staying team keeps its
--      lineup, the new team gets a fresh one, venue = home team's), and the
--      sitter gets a new match against the BYE (its bye week).
--   4. tables re-dealt for every week touched.
--
-- Rejects a stale plan (a planned match started, was played, or has a locked
-- lineup), a team already on the schedule, or a season that already has a BYE.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.apply_late_join(
  p_team_id       uuid,
  p_season_id     uuid,
  p_past_week_ids uuid[],  -- weeks already under way
  p_updates       jsonb,   -- [{ "matchId", "homeTeamId", "awayTeamId" }]: split matches
  p_byes          jsonb    -- [{ "weekId", "teamId" }]: the sitter of each split match
)
RETURNS uuid -- the new BYE's id
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_status   text;
  v_league   uuid;
  v_roster   integer;
  v_bye      uuid;
  v_weeks    uuid[];
  v_planned  uuid[];
  u          jsonb;
  w          uuid;
BEGIN
  SELECT status, league_id, roster_size INTO v_status, v_league, v_roster
  FROM teams WHERE id = p_team_id AND season_id = p_season_id;
  IF v_status IS NULL THEN RAISE EXCEPTION 'Team not found in this season'; END IF;
  IF v_status <> 'active' THEN RAISE EXCEPTION 'Only an active team can join (status: %)', v_status; END IF;
  IF EXISTS (SELECT 1 FROM matches WHERE home_team_id = p_team_id OR away_team_id = p_team_id) THEN
    RAISE EXCEPTION 'This team is already on the schedule';
  END IF;
  IF EXISTS (SELECT 1 FROM teams WHERE season_id = p_season_id AND status = 'bye') THEN
    RAISE EXCEPTION 'This season already has a BYE; fill it instead';
  END IF;

  -- Every split match: this season, unplayed, no locked lineup.
  v_planned := array(SELECT (e->>'matchId')::uuid FROM jsonb_array_elements(coalesce(p_updates, '[]')) e);
  IF EXISTS (
    SELECT 1 FROM unnest(v_planned) AS pid(id)
    LEFT JOIN matches mm ON mm.id = pid.id
    WHERE mm.id IS NULL OR mm.season_id <> p_season_id
       OR mm.status <> 'scheduled' OR mm.winner_team_id IS NOT NULL
       OR EXISTS (SELECT 1 FROM match_lineups ml WHERE ml.match_id = mm.id AND ml.locked)
  ) THEN
    RAISE EXCEPTION 'The schedule changed since this was planned (a match started, was played or no longer exists). Please try again.';
  END IF;
  IF EXISTS (SELECT 1 FROM unnest(coalesce(p_past_week_ids, '{}')) AS pw(id)
             LEFT JOIN season_weeks sw ON sw.id = pw.id
             WHERE sw.id IS NULL OR sw.season_id <> p_season_id) THEN
    RAISE EXCEPTION 'A played week is not in this season';
  END IF;

  -- 1. The BYE.
  INSERT INTO teams (season_id, league_id, captain_id, team_name, roster_size, status, home_venue_id)
  VALUES (p_season_id, v_league, NULL, 'BYE', v_roster, 'bye', NULL)
  RETURNING id INTO v_bye;

  -- 2. Weeks already under way: no winner, no points.
  FOREACH w IN ARRAY coalesce(p_past_week_ids, '{}') LOOP
    INSERT INTO matches (season_id, season_week_id, match_number, home_team_id, away_team_id, status, winner_team_id)
    VALUES (p_season_id, w,
            (SELECT coalesce(max(match_number), 0) + 1 FROM matches WHERE season_week_id = w),
            p_team_id, v_bye, 'forfeited', NULL);
  END LOOP;

  -- 3. Remaining weeks: split matches, then the sitter's bye week.
  FOR u IN SELECT * FROM jsonb_array_elements(coalesce(p_updates, '[]')) LOOP
    PERFORM _odd_drop_rewrite_match((u->>'matchId')::uuid, (u->>'homeTeamId')::uuid, (u->>'awayTeamId')::uuid);
  END LOOP;
  FOR u IN SELECT * FROM jsonb_array_elements(coalesce(p_byes, '[]')) LOOP
    INSERT INTO matches (season_id, season_week_id, match_number, home_team_id, away_team_id, status)
    VALUES (p_season_id, (u->>'weekId')::uuid,
            (SELECT coalesce(max(match_number), 0) + 1 FROM matches WHERE season_week_id = (u->>'weekId')::uuid),
            (u->>'teamId')::uuid, v_bye, 'scheduled');
  END LOOP;

  -- Guard: the plan covered every remaining week (the new team plays once in
  -- each week that has an unplayed match, and nobody plays twice in a week).
  IF EXISTS (
    SELECT 1 FROM matches m
    WHERE m.season_id = p_season_id AND m.home_team_id IS NOT NULL
    GROUP BY m.season_week_id
    HAVING bool_or(m.status = 'scheduled')
       AND count(*) FILTER (WHERE p_team_id IN (m.home_team_id, m.away_team_id)) <> 1
  ) THEN
    RAISE EXCEPTION 'The plan missed a week for the new team. Please try again.';
  END IF;

  -- 4. Tables.
  v_weeks := array(SELECT DISTINCT season_week_id FROM matches
                   WHERE home_team_id IN (p_team_id, v_bye) OR away_team_id IN (p_team_id, v_bye));
  PERFORM assign_tables_for_week(x) FROM unnest(v_weeks) AS x;

  RETURN v_bye;
END;
$$;

GRANT EXECUTE ON FUNCTION public.apply_late_join(uuid, uuid, uuid[], jsonb, jsonb) TO authenticated;

COMMENT ON FUNCTION public.apply_late_join(uuid, uuid, uuid[], jsonb, jsonb) IS
'Scenario F (Ed 2026-12-13): a team joins an even league mid-season. Creates a BYE; weeks already under way get "new team vs BYE" as forfeited with no winner/no points; each remaining week one match is split (new team takes the sitter''s place, the sitter plays the BYE); tables re-dealt. Applies the plan from planLateJoin.ts atomically; rejects a stale plan. Returns the BYE id.';
