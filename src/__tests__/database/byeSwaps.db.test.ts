/**
 * @fileoverview DB integration test for the BYE swaps (Ed 2026-12-13,
 * docs/list/2026-11-21-gated-odd-league-drop.md):
 *
 *   drop_team_to_bye_preseason (scenario A): before any game, dropping a team
 *     from an even league turns that team row into the BYE. Its name, captain,
 *     players and venue go; its lineup is emptied; the schedule (who plays
 *     whom) is unchanged and the opponent's lineup is untouched. Refused for a
 *     league that already has a BYE or has played a game.
 *
 *   finish_bye_fill (scenarios D + H): after the BYE row is filled in place
 *     (name, captain, venue, active), its settled bye weeks go back to
 *     unplayed, its home matches (past ones too) get its venue, and a match between two other
 *     teams keeps its result. Refused without a captain or while still a BYE.
 *
 * Raw pg (RPCs called directly, no supabase-js writes → no jsdom pragma).
 * Run: `pnpm test:run src/__tests__/database/byeSwaps`
 */

import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Pool } from 'pg';
import { getPostgresPool, closePostgresPool } from '@/test/dbTestUtils';

describe('BYE swaps for add and drop', () => {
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
      await pool.query(`DELETE FROM team_players WHERE ${seasonFilter}`, [orgId]);
      await pool.query(`DELETE FROM teams WHERE ${seasonFilter}`, [orgId]);
      await pool.query(`DELETE FROM season_weeks WHERE ${seasonFilter}`, [orgId]);
      await pool.query(`DELETE FROM seasons WHERE league_id IN (SELECT id FROM leagues WHERE organization_id = $1)`, [orgId]);
      await pool.query(`DELETE FROM leagues WHERE organization_id = $1`, [orgId]);
      await pool.query(`DELETE FROM organizations WHERE id = $1`, [orgId]);
    }
    await pool.query(`DELETE FROM venues WHERE id = ANY($1)`, [venueIds.splice(0)]);
  });

  const one = async (sql: string, params: unknown[]) => (await pool.query<{ id: string }>(sql, params)).rows[0].id;
  const row = async (sql: string, params: unknown[]) => (await pool.query(sql, params)).rows[0];

  /** An org + league + season with a past and a future week. */
  async function buildSeason() {
    const member = (await pool.query<{ id: string }>('SELECT id FROM members ORDER BY id LIMIT 1')).rows[0].id;
    const orgId = await one(
      `INSERT INTO organizations (organization_name, organization_address, organization_city,
         organization_state, organization_zip_code, organization_email, organization_phone,
         stripe_customer_id, payment_method_id, card_last4, card_brand, expiry_month, expiry_year,
         billing_zip, created_by)
       VALUES ('ByeSwapOrg','1 St','City','ST','00000','o@e.com','555','c','p','4242','visa',12,2030,'00000',$1) RETURNING id`,
      [member]);
    orgIds.push(orgId);
    const leagueId = await one(`INSERT INTO leagues (organization_id, game_type, day_of_week, league_start_date)
       VALUES ($1,'eight_ball','monday','2026-01-01') RETURNING id`, [orgId]);
    const seasonId = await one(`INSERT INTO seasons (league_id, season_name, start_date, end_date, season_length)
       VALUES ($1,'S1','2026-01-01','2026-12-01',12) RETURNING id`, [leagueId]);
    const week = (date: string) => one(`INSERT INTO season_weeks (season_id, scheduled_date, week_name, week_type)
       VALUES ($1,$2,'W','regular') RETURNING id`, [seasonId, date]);
    const venue = async (name: string) => {
      const id = await one(`INSERT INTO venues (name, street_address, city, state, zip_code, phone, bar_box_table_numbers)
         VALUES ($1,'1 St','City','ST','00000','555','{1,2}') RETURNING id`, [name]);
      venueIds.push(id);
      return id;
    };
    const team = (name: string, status = 'active', venueId: string | null = null) =>
      one(`INSERT INTO teams (season_id, league_id, team_name, roster_size, status, captain_id, home_venue_id)
           VALUES ($1,$2,$3,5,$4,$5,$6) RETURNING id`,
        [seasonId, leagueId, name, status, status === 'bye' ? null : member, venueId]);
    const match = (weekId: string, n: number, home: string, away: string, status = 'scheduled', winner: string | null = null) =>
      one(`INSERT INTO matches (season_id, season_week_id, match_number, home_team_id, away_team_id, status, winner_team_id, scheduled_venue_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7,(SELECT home_venue_id FROM teams WHERE id = $4)) RETURNING id`,
        [seasonId, weekId, n, home, away, status, winner]);
    return { member, seasonId, week, venue, team, match };
  }

  describe('drop_team_to_bye_preseason (A: even league, before play)', () => {
    async function fixture() {
      const s = await buildSeason();
      const w = await s.week('2027-02-08');
      const dVenue = await s.venue('Dropped Bar');
      const dropped = await s.team('Dropped', 'active', dVenue);
      const x = await s.team('X');
      const a = await s.team('A');
      const b = await s.team('B');
      const dMatch = await s.match(w, 1, dropped, x);
      const abMatch = await s.match(w, 2, a, b);
      await pool.query(`INSERT INTO team_players (team_id, member_id, season_id, is_captain) VALUES ($1,$2,$3,true)`,
        [dropped, s.member, s.seasonId]);
      // Both captains entered a player early.
      await pool.query(`UPDATE match_lineups SET player1_id = $1, player1_handicap = 4.5, locked = true
                         WHERE match_id = $2`, [s.member, dMatch]);
      return { ...s, w, dropped, x, a, b, dMatch, abMatch };
    }

    it('turns the team into the BYE and keeps the schedule', async () => {
      const f = await fixture();
      await pool.query('SELECT drop_team_to_bye_preseason($1, $2)', [f.dropped, f.seasonId]);

      const t = await row('SELECT status, team_name, captain_id, home_venue_id FROM teams WHERE id = $1', [f.dropped]);
      expect(t).toEqual({ status: 'bye', team_name: 'BYE', captain_id: null, home_venue_id: null });
      expect((await row('SELECT count(*)::int n FROM team_players WHERE team_id = $1', [f.dropped])).n).toBe(0);

      // Same pairing: the row is now the BYE, so nothing moved.
      const m = await row('SELECT home_team_id, away_team_id FROM matches WHERE id = $1', [f.dMatch]);
      expect([m.home_team_id, m.away_team_id]).toEqual([f.dropped, f.x]);
      expect((await row('SELECT count(*)::int n FROM matches WHERE season_id = $1', [f.seasonId])).n).toBe(2);

      // The BYE's lineup is emptied; X's lineup is untouched.
      const byeL = await row('SELECT player1_id, player1_handicap, locked FROM match_lineups WHERE match_id = $1 AND team_id = $2', [f.dMatch, f.dropped]);
      expect(byeL).toEqual({ player1_id: null, player1_handicap: '0.0', locked: false });
      const xL = await row('SELECT player1_id, player1_handicap, locked FROM match_lineups WHERE match_id = $1 AND team_id = $2', [f.dMatch, f.x]);
      expect(xL).toEqual({ player1_id: f.member, player1_handicap: '4.5', locked: true });
    });

    it('refuses a league that already has a BYE, changing nothing', async () => {
      const f = await fixture();
      await f.team('BYE', 'bye');
      await expect(pool.query('SELECT drop_team_to_bye_preseason($1, $2)', [f.dropped, f.seasonId]))
        .rejects.toThrow(/already has a BYE/);
      expect((await row('SELECT status FROM teams WHERE id = $1', [f.dropped])).status).toBe('active');
    });

    it('refuses once a game has been played, changing nothing', async () => {
      const f = await fixture();
      await pool.query(`UPDATE matches SET status = 'completed', winner_team_id = $1 WHERE id = $2`, [f.a, f.abMatch]);
      await expect(pool.query('SELECT drop_team_to_bye_preseason($1, $2)', [f.dropped, f.seasonId]))
        .rejects.toThrow(/played/);
      expect((await row('SELECT status FROM teams WHERE id = $1', [f.dropped])).status).toBe('active');
    });
  });

  describe('finish_bye_fill (D + H: the BYE is filled in place)', () => {
    async function fixture() {
      const s = await buildSeason();
      const past = await s.week('2026-02-01');
      const next = await s.week('2027-02-08');
      const newVenue = await s.venue('New Bar');
      const y = await s.team('Y');
      const z = await s.team('Z');
      const a = await s.team('A');
      const b = await s.team('B');
      const bye = await s.team('BYE', 'bye');
      // Past week: the sweep settled Y's bye week as Y's win; A beat B for real.
      const pastBye = await s.match(past, 1, y, bye, 'completed', y);
      const pastAB = await s.match(past, 2, a, b, 'completed', a);
      // Another past week the BYE was HOME (Z got the win). The venue trigger
      // on teams skips settled matches, so only the reset can give it a venue.
      const past2 = await s.week('2026-02-15');
      const pastByeHome = await s.match(past2, 1, bye, z, 'completed', z);
      // Next week: the BYE was home to Z.
      const nextBye = await s.match(next, 1, bye, z);
      return { ...s, newVenue, y, z, a, b, bye, pastBye, pastAB, pastByeHome, nextBye };
    }
    /** What the team editor's Fill does: the BYE row becomes a real team. */
    const fill = (f: Awaited<ReturnType<typeof fixture>>, captain: string | null = f.member) =>
      pool.query(`UPDATE teams SET status = 'active', team_name = 'Newcomers', captain_id = $2, home_venue_id = $3 WHERE id = $1`,
        [f.bye, captain, f.newVenue]);

    it('resets the settled bye week, gives home matches the venue, and leaves real results alone', async () => {
      const f = await fixture();
      await fill(f);
      const reset = (await row('SELECT finish_bye_fill($1) AS n', [f.bye])).n;
      expect(reset).toBe(2); // two past bye weeks

      const p = await row('SELECT status, winner_team_id, home_team_id, away_team_id FROM matches WHERE id = $1', [f.pastBye]);
      expect(p).toEqual({ status: 'scheduled', winner_team_id: null, home_team_id: f.y, away_team_id: f.bye });

      expect((await row('SELECT scheduled_venue_id FROM matches WHERE id = $1', [f.nextBye])).scheduled_venue_id).toBe(f.newVenue);
      const ph = await row('SELECT status, winner_team_id, scheduled_venue_id FROM matches WHERE id = $1', [f.pastByeHome]);
      expect(ph).toEqual({ status: 'scheduled', winner_team_id: null, scheduled_venue_id: f.newVenue });

      const ab = await row('SELECT status, winner_team_id FROM matches WHERE id = $1', [f.pastAB]);
      expect(ab).toEqual({ status: 'completed', winner_team_id: f.a });
    });

    it('never resets a match that has games recorded', async () => {
      const f = await fixture();
      await fill(f);
      await pool.query(`INSERT INTO match_games (match_id, game_number, home_action, away_action, game_type, winner_team_id)
                        VALUES ($1, 1, 'breaks', 'racks', 'eight_ball', $2)`, [f.pastBye, f.y]);
      try {
        expect((await row('SELECT finish_bye_fill($1) AS n', [f.bye])).n).toBe(1); // only the other past week
        expect((await row('SELECT status FROM matches WHERE id = $1', [f.pastBye])).status).toBe('completed');
      } finally {
        await pool.query('DELETE FROM match_games WHERE match_id = $1', [f.pastBye]);
      }
    });

    it('refuses without a captain, and while the row is still the BYE', async () => {
      const f = await fixture();
      await expect(pool.query('SELECT finish_bye_fill($1)', [f.bye])).rejects.toThrow(/Fill the BYE first/);
      await fill(f, null);
      await expect(pool.query('SELECT finish_bye_fill($1)', [f.bye])).rejects.toThrow(/captain/);
      expect((await row('SELECT status FROM matches WHERE id = $1', [f.pastBye])).status).toBe('completed');
    });
  });
});
