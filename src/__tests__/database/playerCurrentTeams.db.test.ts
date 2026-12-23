// @vitest-environment jsdom
/**
 * @fileoverview Onboarding 2.7 (Ed 2026-12-22): fetchPlayerCurrentTeams
 * (src/api/queries/playerCurrentTeams.ts, RPC get_player_current_teams)
 * through the app's own supabase client, signed in as a seeded test user.
 *
 * Rule: a player's name shows the teams they're on THIS season (a season that
 * hasn't finished, on a team still playing), with the league's name. Not a
 * finished season's team, not a bye or withdrawn team.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { supabase } from '@/supabaseClient';
import { TEST_USERS, executeSql, requireSeed, closePostgresPool } from '@/test/dbTestUtils';
import { fetchPlayerCurrentTeams } from '@/api/queries/playerCurrentTeams';

describe('fetchPlayerCurrentTeams (real DB)', () => {
  let member: string;
  let playing: { id: string; team_name: string; league_name: string };
  const madeTeams: string[] = [];
  let finishedSeason: string;

  beforeAll(async () => {
    const [m] = await executeSql(
      `INSERT INTO members (first_name, last_name, city, state) VALUES ('Robert', 'Lipham', 'Testville', 'TX') RETURNING id`);
    member = m.id;

    const [team] = await executeSql(
      `SELECT t.id, t.team_name, t.season_id, t.league_id, league_display_name(t.league_id) AS league_name
         FROM teams t JOIN seasons s ON s.id = t.season_id
        WHERE s.status IN ('upcoming', 'scheduled', 'active') AND COALESCE(t.status, 'active') = 'active'
        ORDER BY t.id LIMIT 1`);
    requireSeed(team, 'a playing team in an unfinished season');
    playing = team;

    const [withdrawn] = await executeSql(
      `INSERT INTO teams (season_id, league_id, team_name, roster_size, status)
       VALUES ($1, $2, 'ZZ Withdrawn', 5, 'withdrawn') RETURNING id`, [team.season_id, team.league_id]);
    const [season] = await executeSql(
      `INSERT INTO seasons (league_id, season_name, start_date, end_date, season_length, status)
       SELECT league_id, 'ZZ Old Season', start_date, end_date, season_length, 'completed' FROM seasons WHERE id = $1
       RETURNING id`, [team.season_id]);
    finishedSeason = season.id;
    const [old] = await executeSql(
      `INSERT INTO teams (season_id, league_id, team_name, roster_size) VALUES ($1, $2, 'ZZ Last Season', 5) RETURNING id`,
      [finishedSeason, team.league_id]);
    madeTeams.push(withdrawn.id, old.id);

    for (const [teamId, seasonId] of [[team.id, team.season_id], [withdrawn.id, team.season_id], [old.id, finishedSeason]]) {
      await executeSql(`INSERT INTO team_players (team_id, member_id, season_id) VALUES ($1, $2, $3)`, [teamId, member, seasonId]);
    }
  });

  afterAll(async () => {
    await executeSql(`DELETE FROM team_players WHERE member_id = $1`, [member]);
    await executeSql(`DELETE FROM teams WHERE id = ANY($1)`, [madeTeams]);
    await executeSql(`DELETE FROM seasons WHERE id = $1`, [finishedSeason]);
    await executeSql(`DELETE FROM members WHERE id = $1`, [member]);
    await supabase.auth.signOut();
    await closePostgresPool();
  });

  it("only this season's playing team, with its league", async () => {
    await supabase.auth.signInWithPassword(TEST_USERS.player);
    expect(await fetchPlayerCurrentTeams(member)).toEqual([
      { teamId: playing.id, teamName: playing.team_name, leagueName: playing.league_name },
    ]);
  });

  it('signed out: nothing', async () => {
    await supabase.auth.signOut();
    await expect(fetchPlayerCurrentTeams(member)).rejects.toThrow();
  });
});
