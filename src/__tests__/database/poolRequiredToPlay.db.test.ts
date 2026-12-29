// @vitest-environment jsdom
/**
 * @fileoverview "Being in the organization's Player Pool is what lets you play
 * there" (Ed 2026-12-28), against the local DB. Migration:
 * supabase/migrations/20261229002726_pool_required_to_play.sql.
 *
 * Proves:
 *   1. Leaving takes the player off the organization's CURRENT teams only
 *      (a finished season's roster stays), marks them as left, and says
 *      which teams.
 *   2. A captain of a current team can't leave; nothing changes.
 *   3. Asking to join one of its teams puts a player who left back in.
 *   4. The organization page lists the player's current teams (for the
 *      leave confirm), with which they captain.
 *   5. Edit Team's pre-save check (fetchPlayersWhoLeftPool, the app's own
 *      call) names exactly the players who left, and nobody else.
 *   6. The clean-up left nobody marked as left on a current team.
 *   7. Merging a placeholder into a player who is already in the same pool
 *      works (one row each per pool), and undo gives the placeholder its row back.
 *
 * Transactions are rolled back; the one committed row (for test 5) is removed.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { PoolClient } from 'pg';
import { supabase } from '@/supabaseClient';
import { executeSql, getPostgresPool, requireSeed, TEST_USERS, closePostgresPool } from '@/test/dbTestUtils';
import { fetchPlayersWhoLeftPool } from '@/api/queries/playerPool';

interface Team { team_id: string; team_name: string; season_id: string; league_id: string; org_id: string; pool_id: string }

describe('the pool is required to play', () => {
  let player: { id: string; user_id: string };
  let team: Team;
  let stayer: string | null = null; // test 5's player who did NOT leave

  beforeAll(async () => {
    const [p] = await executeSql(
      `SELECT m.id, m.user_id FROM members m JOIN auth.users u ON u.id = m.user_id WHERE u.email = $1`,
      [TEST_USERS.player.email]);
    requireSeed(p, 'the player@test.com test user');
    player = p;
    // A current team in an organization the player has no part in.
    const [t] = await executeSql(
      `SELECT t.id AS team_id, t.team_name, t.season_id, l.id AS league_id, l.organization_id AS org_id, pp.id AS pool_id
         FROM teams t
         JOIN seasons s ON s.id = t.season_id AND s.status IN ('upcoming', 'scheduled', 'active')
         JOIN leagues l ON l.id = t.league_id
         JOIN player_pools pp ON pp.owner_organization_id = l.organization_id AND pp.pool_type = 'organization'
        WHERE t.status = 'active'
          AND NOT EXISTS (SELECT 1 FROM team_players tp JOIN teams t2 ON t2.id = tp.team_id
                           JOIN leagues l2 ON l2.id = t2.league_id
                          WHERE tp.member_id = $1 AND l2.organization_id = l.organization_id)
          AND NOT EXISTS (SELECT 1 FROM organization_staff os
                           WHERE os.organization_id = l.organization_id AND os.member_id = $1)
        LIMIT 1`, [player.id]);
    requireSeed(t, 'a current team in an organization the player has no part in');
    team = t;
  });

  afterAll(async () => {
    await executeSql(`DELETE FROM player_pool_members WHERE pool_id = $1 AND member_id = ANY($2)`, [team.pool_id, [player.id, stayer].filter(Boolean)]);
    await supabase.auth.signOut();
    await closePostgresPool();
  });

  async function inTx(fn: (c: PoolClient) => Promise<void>) {
    const c = await getPostgresPool().connect();
    try {
      await c.query('BEGIN');
      await c.query(`SELECT set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: player.user_id })]);
      await fn(c);
    } finally {
      await c.query('ROLLBACK');
      c.release();
    }
  }

  const onTeam = async (c: PoolClient, teamId: string) =>
    (await c.query(`SELECT count(*)::int AS n FROM team_players WHERE team_id = $1 AND member_id = $2`, [teamId, player.id])).rows[0].n;
  const optedOut = async (c: PoolClient) =>
    (await c.query(`SELECT opted_out FROM player_pool_members WHERE pool_id = $1 AND member_id = $2`, [team.pool_id, player.id])).rows[0]?.opted_out;

  /** A second team in the same league, in a FINISHED season. */
  async function finishedTeam(c: PoolClient): Promise<string> {
    const season = (await c.query(
      `INSERT INTO seasons (league_id, season_name, start_date, end_date, season_length, status)
       VALUES ($1, 'Pooltest Old Season', '2025-01-01', '2025-03-15', 10, 'completed') RETURNING id`, [team.league_id])).rows[0].id;
    const id = (await c.query(
      `INSERT INTO teams (season_id, league_id, captain_id, team_name, roster_size)
       VALUES ($1, $2, NULL, 'Pooltest Old Team', 5) RETURNING id`, [season, team.league_id])).rows[0].id;
    await c.query(`INSERT INTO team_players (team_id, member_id, season_id) VALUES ($1, $2, $3)`, [id, player.id, season]);
    return id;
  }

  it('1. leaving takes them off current teams only, marks them left, and names the teams', () => inTx(async (c) => {
    await c.query(`INSERT INTO team_players (team_id, member_id, season_id) VALUES ($1, $2, $3)`, [team.team_id, player.id, team.season_id]);
    const old = await finishedTeam(c);

    const r = (await c.query(`SELECT leave_player_pool($1) AS r`, [team.pool_id])).rows[0].r;
    expect(r).toEqual({ ok: true, reason: 'left', removed_from: [team.team_name] });
    expect(await onTeam(c, team.team_id)).toBe(0);
    expect(await onTeam(c, old)).toBe(1);
    expect(await optedOut(c)).toBe(true);
  }));

  it("2. a captain can't leave, and nothing changes", () => inTx(async (c) => {
    await c.query(`INSERT INTO team_players (team_id, member_id, season_id, is_captain) VALUES ($1, $2, $3, true)`,
      [team.team_id, player.id, team.season_id]);
    const r = (await c.query(`SELECT leave_player_pool($1) AS r`, [team.pool_id])).rows[0].r;
    expect(r).toEqual({ ok: false, reason: 'captain', teams: team.team_name });
    expect(await onTeam(c, team.team_id)).toBe(1);
    expect(await optedOut(c)).toBe(false);
  }));

  it('3. asking to join one of its teams puts a player who left back in', () => inTx(async (c) => {
    await c.query(`INSERT INTO player_pool_members (pool_id, member_id, source, opted_out) VALUES ($1, $2, 'team', true)
                   ON CONFLICT (pool_id, member_id) DO UPDATE SET opted_out = true`, [team.pool_id, player.id]);
    expect(await optedOut(c)).toBe(true);
    await c.query(`INSERT INTO team_join_requests (team_id, requested_by_user_id) VALUES ($1, $2)`, [team.team_id, player.user_id]);
    expect(await optedOut(c)).toBe(false);
  }));

  it('4. the page lists their current teams, and which they captain', () => inTx(async (c) => {
    await c.query(`INSERT INTO team_players (team_id, member_id, season_id, is_captain) VALUES ($1, $2, $3, true)`,
      [team.team_id, player.id, team.season_id]);
    await finishedTeam(c);
    const me = (await c.query(`SELECT get_player_pool_public($1) AS v`, [team.pool_id])).rows[0].v.me;
    expect(me.current_teams).toEqual([{ team_name: team.team_name, is_captain: true }]);
  }));

  it("5. Edit Team's check names exactly the players who left", async () => {
    const [someoneElse] = await executeSql(
      `SELECT m.id FROM members m JOIN auth.users u ON u.id = m.user_id WHERE u.email = $1`, [TEST_USERS.captain.email]);
    requireSeed(someoneElse, 'the captain@test.com test user');
    stayer = someoneElse.id;
    // In the same pool and NOT left: must not be named.
    await executeSql(
      `INSERT INTO player_pool_members (pool_id, member_id, source) VALUES ($1, $2, 'team')
       ON CONFLICT (pool_id, member_id) DO UPDATE SET opted_out = false`, [team.pool_id, someoneElse.id]);
    await executeSql(
      `INSERT INTO player_pool_members (pool_id, member_id, source, opted_out) VALUES ($1, $2, 'team', true)
       ON CONFLICT (pool_id, member_id) DO UPDATE SET opted_out = true`, [team.pool_id, player.id]);
    const [p] = await executeSql(`SELECT first_name, last_name FROM members WHERE id = $1`, [player.id]);
    const [o] = await executeSql(`SELECT organization_name FROM organizations WHERE id = $1`, [team.org_id]);

    await supabase.auth.signOut();
    const { error } = await supabase.auth.signInWithPassword(TEST_USERS.captain);
    if (error) throw new Error(error.message);
    const left = await fetchPlayersWhoLeftPool(team.league_id, [player.id, someoneElse.id]);
    expect(left).toEqual([{ member_id: player.id, name: `${p.first_name} ${p.last_name}`, organization_name: o.organization_name }]);
    expect(await fetchPlayersWhoLeftPool(team.league_id, [someoneElse.id])).toEqual([]);
  });

  it('6. after the clean-up, nobody marked as left is on a current team', async () => {
    const stuck = await executeSql(
      `SELECT pm.member_id FROM player_pool_members pm
         JOIN player_pools pp ON pp.id = pm.pool_id AND pp.pool_type = 'organization'
        WHERE pm.opted_out AND EXISTS (
          SELECT 1 FROM team_players tp JOIN teams t ON t.id = tp.team_id
            JOIN seasons s ON s.id = t.season_id JOIN leagues l ON l.id = t.league_id
           WHERE tp.member_id = pm.member_id AND l.organization_id = pp.owner_organization_id
             AND s.status IN ('upcoming', 'scheduled', 'active'))`);
    expect(stuck).toEqual([]);
  });

  it('7. merging a placeholder into a player already in the same pool works, and undo restores it', () => inTx(async (c) => {
    const ph = (await c.query(
      `INSERT INTO members (first_name, last_name, city, state, user_id) VALUES ('Pooltest', 'Placeholder', 'Mesa', 'AZ', NULL) RETURNING id`)).rows[0].id;
    await c.query(`INSERT INTO team_players (team_id, member_id, season_id) VALUES ($1, $2, $3)`, [team.team_id, ph, team.season_id]);
    await c.query(`INSERT INTO player_pool_members (pool_id, member_id, source) VALUES ($1, $2, 'prospect')
                   ON CONFLICT (pool_id, member_id) DO UPDATE SET opted_out = false`, [team.pool_id, player.id]);
    const rows = async (m: string) =>
      (await c.query(`SELECT count(*)::int AS n FROM player_pool_members WHERE pool_id = $1 AND member_id = $2`, [team.pool_id, m])).rows[0].n;
    expect([await rows(ph), await rows(player.id)]).toEqual([1, 1]);
    // The operator's note on the placeholder must survive the round trip.
    await c.query(`UPDATE player_pool_members SET owner_note = 'pays cash' WHERE pool_id = $1 AND member_id = $2`, [team.pool_id, ph]);

    const merge = (await c.query(`SELECT * FROM merge_placeholder_into_member_v2($1, $2, $2, 'lo_initiated', $3)`,
      [ph, player.id, team.org_id])).rows[0];
    expect(merge.error_message).toBeNull();
    expect([await rows(ph), await rows(player.id)]).toEqual([0, 1]);
    expect(await onTeam(c, team.team_id)).toBe(1);

    const undo = (await c.query(`SELECT * FROM undo_merge_placeholder($1, $2, $3)`, [merge.archive_id, team.org_id, player.id])).rows[0];
    expect(undo).toMatchObject({ success: true, missing_rows: 0 });
    expect([await rows(ph), await rows(player.id)]).toEqual([1, 1]);
    expect((await c.query(`SELECT owner_note FROM player_pool_members WHERE pool_id = $1 AND member_id = $2`,
      [team.pool_id, ph])).rows[0].owner_note).toBe('pays cash');
  }));
});
