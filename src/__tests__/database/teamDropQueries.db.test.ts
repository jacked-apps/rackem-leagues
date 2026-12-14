// @vitest-environment jsdom
/**
 * @fileoverview DB integration test for teamDropQueries (the calls behind
 * Manage Teams' trash-can action):
 *   - countTeamMatches counts the team's matches, home or away, and not
 *     other teams' matches;
 *   - countTeamPlayedMatches counts only played/settled ones (a winner, or a
 *     status past scheduled), not upcoming ones;
 *   - deleteTeamWithoutMatches removes the team row;
 *   - dropTeamMidSeason withdraws the team and hands its upcoming match to a
 *     new BYE, leaving its played match alone.
 *
 * supabase-js delete + rpc → jsdom pragma.
 * Run: `pnpm test:run src/__tests__/database/teamDropQueries`
 */

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Pool } from 'pg';
import { getPostgresPool, closePostgresPool } from '@/test/dbTestUtils';
import {
  countTeamMatches,
  countTeamPlayedMatches,
  deleteTeamWithoutMatches,
  dropTeamMidSeason,
} from '@/operator/team-management/teamDropQueries';

describe('teamDropQueries', () => {
  let pool: Pool;
  const orgIds: string[] = [];

  beforeAll(() => { pool = getPostgresPool(); });
  afterAll(async () => { await closePostgresPool(); });

  afterEach(async () => {
    for (const orgId of orgIds.splice(0)) {
      const seasonFilter = `season_id IN (SELECT s.id FROM seasons s JOIN leagues l ON l.id = s.league_id WHERE l.organization_id = $1)`;
      const matchFilter = `match_id IN (SELECT mt.id FROM matches mt WHERE mt.${seasonFilter})`;
      await pool.query(`DELETE FROM match_lineups WHERE ${matchFilter}`, [orgId]);
      await pool.query(`DELETE FROM matches WHERE ${seasonFilter}`, [orgId]);
      await pool.query(`DELETE FROM teams WHERE ${seasonFilter}`, [orgId]);
      await pool.query(`DELETE FROM season_weeks WHERE ${seasonFilter}`, [orgId]);
      await pool.query(`DELETE FROM seasons WHERE league_id IN (SELECT id FROM leagues WHERE organization_id = $1)`, [orgId]);
      await pool.query(`DELETE FROM leagues WHERE organization_id = $1`, [orgId]);
      await pool.query(`DELETE FROM organizations WHERE id = $1`, [orgId]);
    }
  });

  const one = async (sql: string, params: unknown[]) => (await pool.query<{ id: string }>(sql, params)).rows[0].id;

  /** 4 teams; T played A (won) last month and is due to play B next month; C plays A next month. */
  async function fixture() {
    const member = (await pool.query<{ id: string }>('SELECT id FROM members ORDER BY id LIMIT 1')).rows[0].id;
    const orgId = await one(
      `INSERT INTO organizations (organization_name, organization_address, organization_city,
         organization_state, organization_zip_code, organization_email, organization_phone,
         stripe_customer_id, payment_method_id, card_last4, card_brand, expiry_month, expiry_year,
         billing_zip, created_by)
       VALUES ('DropQueriesOrg','1 St','City','ST','00000','o@e.com','555','c','p','4242','visa',12,2030,'00000',$1) RETURNING id`,
      [member]);
    orgIds.push(orgId);
    const leagueId = await one(`INSERT INTO leagues (organization_id, game_type, day_of_week, league_start_date)
       VALUES ($1,'eight_ball','monday','2026-01-01') RETURNING id`, [orgId]);
    const seasonId = await one(`INSERT INTO seasons (league_id, season_name, start_date, end_date, season_length)
       VALUES ($1,'S1','2026-01-01','2027-12-01',12) RETURNING id`, [leagueId]);
    const week = (d: string) => one(`INSERT INTO season_weeks (season_id, scheduled_date, week_name, week_type)
       VALUES ($1,$2,'W','regular') RETURNING id`, [seasonId, d]);
    const team = (name: string) => one(`INSERT INTO teams (season_id, league_id, team_name, roster_size, status, captain_id)
       VALUES ($1,$2,$3,5,'active',$4) RETURNING id`, [seasonId, leagueId, name, member]);
    const [t, a, b, c, lonely] = [await team('T'), await team('A'), await team('B'), await team('C'), await team('Lonely')];
    const past = await week('2026-02-01');
    const next = await week('2027-02-01');
    const match = (w: string, n: number, h: string, aw: string, status = 'scheduled', winner: string | null = null) =>
      one(`INSERT INTO matches (season_id, season_week_id, match_number, home_team_id, away_team_id, status, winner_team_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`, [seasonId, w, n, h, aw, status, winner]);
    const played = await match(past, 1, a, t, 'completed', t); // T away, played
    const upcoming = await match(next, 1, t, b); // T home, upcoming
    await match(next, 2, c, a); // not T's
    return { seasonId, t, a, b, lonely, played, upcoming };
  }

  it("counts the team's matches home and away, not other teams'", async () => {
    const f = await fixture();
    expect(await countTeamMatches(f.t)).toBe(2);
    expect(await countTeamMatches(f.lonely)).toBe(0);
  });

  it('counts only played or settled matches', async () => {
    const f = await fixture();
    expect(await countTeamPlayedMatches(f.t)).toBe(1); // not the upcoming one
    expect(await countTeamPlayedMatches(f.b)).toBe(0);
  });

  it('deletes a team that has no matches', async () => {
    const f = await fixture();
    await deleteTeamWithoutMatches(f.lonely);
    expect((await pool.query('SELECT count(*)::int n FROM teams WHERE id = $1', [f.lonely])).rows[0].n).toBe(0);
  });

  it('mid-season drop: team withdrawn, its upcoming match goes to a new BYE, played match kept', async () => {
    const f = await fixture();
    await dropTeamMidSeason(f.t, f.seasonId);
    expect((await pool.query('SELECT status FROM teams WHERE id = $1', [f.t])).rows[0].status).toBe('withdrawn');
    const bye = (await pool.query(`SELECT id FROM teams WHERE season_id = $1 AND status = 'bye'`, [f.seasonId])).rows;
    expect(bye).toHaveLength(1);
    const up = (await pool.query('SELECT home_team_id, away_team_id FROM matches WHERE id = $1', [f.upcoming])).rows[0];
    expect(up).toEqual({ home_team_id: bye[0].id, away_team_id: f.b });
    const pl = (await pool.query('SELECT away_team_id, winner_team_id FROM matches WHERE id = $1', [f.played])).rows[0];
    expect(pl).toEqual({ away_team_id: f.t, winner_team_id: f.t });
  });
});
