// @vitest-environment jsdom
/**
 * @fileoverview DB integration test for scenario F (Ed 2026-12-13): a team
 * joins a 4-team league after 2 of 4 weeks. applyLateJoin (app plan +
 * apply_late_join) must:
 *   - create a BYE;
 *   - record each played week as "new team vs BYE", forfeited with no winner,
 *     so the standings give the new team no row and nobody a win;
 *   - leave played matches exactly as they were;
 *   - in each remaining week, fit the new team in once, give one team the bye,
 *     and keep everyone else playing once; its home matches at its venue;
 *   - refuse a team already on the schedule, changing nothing.
 * Also fetchSeasonTeamNames (the editor's name checks): every team in the
 * season incl. withdrawn, never the BYE, never another season's team.
 *
 * supabase-js rpc (a POST) → jsdom pragma.
 * Run: `pnpm test:run src/__tests__/database/lateJoin`
 */

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Pool } from 'pg';
import { getPostgresPool, closePostgresPool } from '@/test/dbTestUtils';
import { applyLateJoin } from '@/operator/team-management/lateJoin';
import { fetchSeasonStandings } from '@/api/queries/standings';
import { fetchSeasonTeamNames } from '@/operator/team-management/seasonTeamNames';

describe('applyLateJoin (team joins an even league mid-season)', () => {
  let pool: Pool;
  const orgIds: string[] = [];
  const venueIds: string[] = [];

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
    await pool.query(`DELETE FROM venues WHERE id = ANY($1)`, [venueIds.splice(0)]);
  });

  const one = async (sql: string, params: unknown[]) => (await pool.query<{ id: string }>(sql, params)).rows[0].id;

  async function fixture() {
    const member = (await pool.query<{ id: string }>('SELECT id FROM members ORDER BY id LIMIT 1')).rows[0].id;
    const orgId = await one(
      `INSERT INTO organizations (organization_name, organization_address, organization_city,
         organization_state, organization_zip_code, organization_email, organization_phone,
         stripe_customer_id, payment_method_id, card_last4, card_brand, expiry_month, expiry_year,
         billing_zip, created_by)
       VALUES ('LateJoinOrg','1 St','City','ST','00000','o@e.com','555','c','p','4242','visa',12,2030,'00000',$1) RETURNING id`,
      [member]);
    orgIds.push(orgId);
    const leagueId = await one(`INSERT INTO leagues (organization_id, game_type, day_of_week, league_start_date)
       VALUES ($1,'eight_ball','monday','2026-01-01') RETURNING id`, [orgId]);
    const seasonId = await one(`INSERT INTO seasons (league_id, season_name, start_date, end_date, season_length)
       VALUES ($1,'S1','2026-01-01','2027-12-01',12) RETURNING id`, [leagueId]);
    const nVenue = await one(`INSERT INTO venues (name, street_address, city, state, zip_code, phone, bar_box_table_numbers)
       VALUES ('New Bar','1 St','City','ST','00000','555','{1,2}') RETURNING id`, []);
    venueIds.push(nVenue);
    const team = (name: string, venue: string | null = null) =>
      one(`INSERT INTO teams (season_id, league_id, team_name, roster_size, status, captain_id, home_venue_id)
           VALUES ($1,$2,$3,5,'active',$4,$5) RETURNING id`, [seasonId, leagueId, name, member, venue]);
    const [a, b, c, d] = [await team('A'), await team('B'), await team('C'), await team('D')];
    const dates = ['2026-02-01', '2026-02-08', '2027-02-15', '2027-02-22'];
    const weeks: string[] = [];
    for (const dt of dates) {
      weeks.push(await one(`INSERT INTO season_weeks (season_id, scheduled_date, week_name, week_type)
         VALUES ($1,$2,'W','regular') RETURNING id`, [seasonId, dt]));
    }
    const pairs = [[a, b, c, d], [a, c, b, d], [a, d, b, c], [b, a, d, c]];
    const played: string[] = [];
    for (let w = 0; w < 4; w++) {
      const [h1, a1, h2, a2] = pairs[w];
      for (const [n, h, aw] of [[1, h1, a1], [2, h2, a2]] as const) {
        const id = await one(`INSERT INTO matches (season_id, season_week_id, match_number, home_team_id, away_team_id, status, winner_team_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
          [seasonId, weeks[w], n, h, aw, w < 2 ? 'completed' : 'scheduled', w < 2 ? h : null]);
        if (w < 2) played.push(id);
      }
    }
    const n = await team('Newcomers', nVenue);
    return { seasonId, weeks, played, n, nVenue, real: [a, b, c, d] };
  }

  const matchesIn = async (weekId: string) =>
    (await pool.query(`SELECT home_team_id, away_team_id, status, winner_team_id, scheduled_venue_id
                         FROM matches WHERE season_week_id = $1`, [weekId])).rows;

  it('records the played weeks as no win/no loss, and fits the new team into the rest', async () => {
    const f = await fixture();
    const playedBefore = (await pool.query('SELECT * FROM matches WHERE id = ANY($1) ORDER BY id', [f.played])).rows;
    const standingsBefore = await fetchSeasonStandings(f.seasonId);

    expect(await applyLateJoin(f.n, f.seasonId)).toEqual({ missedWeeks: 2, scheduledWeeks: 2 });

    const bye = (await pool.query(`SELECT id FROM teams WHERE season_id = $1 AND status = 'bye'`, [f.seasonId])).rows;
    expect(bye).toHaveLength(1);
    const byeId = bye[0].id;

    for (const w of f.weeks.slice(0, 2)) {
      const nv = (await matchesIn(w)).filter((m) => m.home_team_id === f.n);
      expect(nv).toEqual([{ home_team_id: f.n, away_team_id: byeId, status: 'forfeited', winner_team_id: null, scheduled_venue_id: null }]);
    }
    const playedAfter = (await pool.query('SELECT * FROM matches WHERE id = ANY($1) ORDER BY id', [f.played])).rows;
    expect(playedAfter.map(({ updated_at: _u, ...r }) => r)).toEqual(playedBefore.map(({ updated_at: _u, ...r }) => r));
    // No row for the new team, and nobody's record moved.
    expect(await fetchSeasonStandings(f.seasonId)).toEqual(standingsBefore);

    for (const w of f.weeks.slice(2)) {
      const ms = await matchesIn(w);
      expect(ms).toHaveLength(3);
      const seen = ms.flatMap((m) => [m.home_team_id, m.away_team_id]).sort();
      expect(seen).toEqual([...f.real, f.n, byeId].sort()); // everyone once
      const nHome = ms.find((m) => m.home_team_id === f.n);
      if (nHome) expect(nHome.scheduled_venue_id).toBe(f.nVenue);
    }
  });

  it('refuses a team already on the schedule, changing nothing', async () => {
    const f = await fixture();
    await applyLateJoin(f.n, f.seasonId);
    const count = async () => (await pool.query('SELECT count(*)::int n FROM matches WHERE season_id = $1', [f.seasonId])).rows[0].n;
    const before = await count();
    await expect(applyLateJoin(f.n, f.seasonId)).rejects.toThrow(/already on the schedule/);
    expect(await count()).toBe(before);
  });

  it("the editor's name list has every team incl. withdrawn, but not the BYE or other seasons", async () => {
    const f = await fixture();
    await applyLateJoin(f.n, f.seasonId); // adds the BYE
    await pool.query(`UPDATE teams SET status = 'withdrawn' WHERE id = $1`, [f.real[0]]);
    const other = await fixture(); // a second org/season with the same names
    const names = await fetchSeasonTeamNames(f.seasonId);
    expect(names.map((t) => t.name).sort()).toEqual(['A', 'B', 'C', 'D', 'Newcomers']);
    expect(names.map((t) => t.id)).not.toContain(other.n);
  });
});
