/**
 * @fileoverview Team players are in their organization's Player Pool (Ed
 * 2026-12-28), against the local DB. Migration:
 * supabase/migrations/20261228232533_team_players_join_org_pool.sql.
 *
 * Proves:
 *   1. Putting a registered player on a team puts them in that organization's
 *      pool ('team').
 *   2. A 'previous' row (kept for the operator's hide/note) becomes 'team'
 *      and keeps the operator's hide.
 *   3. Someone who left the pool is refused a current team (20261229002726)
 *      and stays out.
 *   4. A placeholder is added too (20261229002726: they're players the
 *      operator needs to find), and stays in when it becomes a registered player.
 *   5. The organization's page knows a team player (belongs, share token) and
 *      its staff (belongs, is_staff, can open a closed pool), and not an
 *      outsider.
 *   6. The one-time sweep left no registered team player out of the pool
 *      (except people who removed themselves).
 *   7-9. Staff are in it too (20261228235945): a new staff member joins as
 *      'staff', an existing source or a removal is kept, and the sweep left no
 *      staff member out.
 *
 * Every write is in a transaction that's rolled back.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { PoolClient } from 'pg';
import { executeSql, getPostgresPool, requireSeed, TEST_USERS, closePostgresPool } from '@/test/dbTestUtils';

interface Team { team_id: string; season_id: string; org_id: string; pool_id: string; join_token: string }

describe('team players join their organization pool', () => {
  let player: { id: string; user_id: string };
  let team: Team;

  beforeAll(async () => {
    const [p] = await executeSql(
      `SELECT m.id, m.user_id FROM members m JOIN auth.users u ON u.id = m.user_id WHERE u.email = $1`,
      [TEST_USERS.player.email]);
    requireSeed(p, 'the player@test.com test user');
    player = p;
    // A team in an organization (with its pool) that the player isn't on.
    const [t] = await executeSql(
      `SELECT t.id AS team_id, t.season_id, l.organization_id AS org_id, pp.id AS pool_id, pp.join_token
         FROM teams t
         JOIN leagues l ON l.id = t.league_id
         JOIN player_pools pp ON pp.owner_organization_id = l.organization_id AND pp.pool_type = 'organization'
        WHERE NOT EXISTS (SELECT 1 FROM team_players tp
                            JOIN teams t2 ON t2.id = tp.team_id
                            JOIN leagues l2 ON l2.id = t2.league_id
                           WHERE tp.member_id = $1 AND l2.organization_id = l.organization_id)
          AND NOT EXISTS (SELECT 1 FROM organization_staff os
                           WHERE os.organization_id = l.organization_id AND os.member_id = $1)
        LIMIT 1`, [player.id]);
    requireSeed(t, 'a team in an organization the player has no part in');
    team = t;
  });

  afterAll(async () => { await closePostgresPool(); });

  /** Run in a transaction that's always rolled back. */
  async function inTx(fn: (c: PoolClient) => Promise<void>) {
    const c = await getPostgresPool().connect();
    try {
      await c.query('BEGIN');
      await c.query(`DELETE FROM player_pool_members WHERE pool_id = $1 AND member_id = $2`, [team.pool_id, player.id]);
      await fn(c);
    } finally {
      await c.query('ROLLBACK');
      c.release();
    }
  }

  const poolRow = async (c: PoolClient, memberId: string) =>
    (await c.query(`SELECT source, hidden, opted_out FROM player_pool_members WHERE pool_id = $1 AND member_id = $2`,
      [team.pool_id, memberId])).rows[0];

  const addToTeam = (c: PoolClient, memberId: string) =>
    c.query(`INSERT INTO team_players (team_id, member_id, season_id) VALUES ($1, $2, $3)`,
      [team.team_id, memberId, team.season_id]);

  it('1. a registered player put on a team is in its organization pool', () => inTx(async (c) => {
    expect(await poolRow(c, player.id)).toBeUndefined();
    await addToTeam(c, player.id);
    expect(await poolRow(c, player.id)).toEqual({ source: 'team', hidden: false, opted_out: false });
  }));

  it("2. a 'previous' row becomes 'team' and keeps the operator's hide", () => inTx(async (c) => {
    await c.query(`INSERT INTO player_pool_members (pool_id, member_id, source, hidden) VALUES ($1, $2, 'previous', true)`,
      [team.pool_id, player.id]);
    await addToTeam(c, player.id);
    expect(await poolRow(c, player.id)).toEqual({ source: 'team', hidden: true, opted_out: false });
  }));

  // 20261229002726: someone who left can't be put on a current team at all.
  it('3. someone who left the pool is refused a current team, and stays out', () => inTx(async (c) => {
    await c.query(`INSERT INTO player_pool_members (pool_id, member_id, source, opted_out) VALUES ($1, $2, 'invited', true)`,
      [team.pool_id, player.id]);
    await c.query('SAVEPOINT add');
    await expect(addToTeam(c, player.id)).rejects.toThrow(/PLAYER_LEFT_POOL: .* left the .* Player Pool/);
    await c.query('ROLLBACK TO SAVEPOINT add');
    expect(await poolRow(c, player.id)).toEqual({ source: 'invited', hidden: false, opted_out: true });
  }));

  it('4. a placeholder is in the pool as soon as it is on a team, and stays in once registered', () => inTx(async (c) => {
    const ph = (await c.query(
      `INSERT INTO members (first_name, last_name, city, state) VALUES ('Pool', 'Placeholder', 'Mesa', 'AZ') RETURNING id`)).rows[0].id;
    await addToTeam(c, ph);
    expect(await poolRow(c, ph)).toEqual({ source: 'team', hidden: false, opted_out: false });

    const uid = (await c.query(`INSERT INTO auth.users (id, email) VALUES (gen_random_uuid(), 'pool-ph@test.local') RETURNING id`)).rows[0].id;
    await c.query(`UPDATE members SET user_id = $1 WHERE id = $2`, [uid, ph]);
    expect(await poolRow(c, ph)).toEqual({ source: 'team', hidden: false, opted_out: false });
  }));

  const view = async (c: PoolClient, byId: boolean) => {
    await c.query(`SELECT set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: player.user_id })]);
    const r = await c.query(`SELECT get_player_pool_public($1, $2) AS v`,
      byId ? [team.pool_id, null] : [null, team.join_token]);
    return r.rows[0].v;
  };

  it('5a. the page knows a team player and gives them the share link; not an outsider', () => inTx(async (c) => {
    const outsider = await view(c, false);
    expect(outsider.me).toBeNull();

    await addToTeam(c, player.id);
    const known = await view(c, false);
    expect(known.me).toMatchObject({ belongs: true, is_staff: false, in_pool: true, share_token: team.join_token });
  }));

  it('5b. staff belong and can open their closed pool by its id', () => inTx(async (c) => {
    await c.query(`UPDATE player_pools SET is_open = false WHERE id = $1`, [team.pool_id]);
    expect((await view(c, true)).found).toBe(false);

    await c.query(`INSERT INTO organization_staff (organization_id, member_id, position) VALUES ($1, $2, 'admin')`,
      [team.org_id, player.id]);
    const staff = await view(c, true);
    expect(staff.found).toBe(true);
    // Made staff = in the pool too (20261228235945).
    expect(staff.me).toMatchObject({ belongs: true, is_staff: true, in_pool: true, share_token: team.join_token });
  }));

  it('6. after the one-time sweep, no registered team player is missing from the pool', async () => {
    const missing = await executeSql(
      `SELECT DISTINCT tp.member_id, pp.id AS pool_id
         FROM team_players tp
         JOIN members m ON m.id = tp.member_id AND m.user_id IS NOT NULL
         JOIN teams t ON t.id = tp.team_id
         JOIN leagues l ON l.id = t.league_id
         JOIN player_pools pp ON pp.owner_organization_id = l.organization_id AND pp.pool_type = 'organization'
         LEFT JOIN player_pool_members pm ON pm.pool_id = pp.id AND pm.member_id = tp.member_id
        WHERE pm.id IS NULL OR pm.source = 'previous'`);
    expect(missing).toEqual([]);
  });
  // Ed 2026-12-28: staff are in the pool too (20261228235945_staff_join_org_pool.sql).
  const makeStaff = (c: PoolClient) =>
    c.query(`INSERT INTO organization_staff (organization_id, member_id, position) VALUES ($1, $2, 'admin')`,
      [team.org_id, player.id]);

  it('7. a new staff member is in the pool as staff', () => inTx(async (c) => {
    await makeStaff(c);
    expect(await poolRow(c, player.id)).toEqual({ source: 'staff', hidden: false, opted_out: false });
  }));

  it('8. staff who already play keep their team source; one who removed themselves stays removed', () => inTx(async (c) => {
    await addToTeam(c, player.id);
    await makeStaff(c);
    expect((await poolRow(c, player.id)).source).toBe('team');

    await c.query(`DELETE FROM organization_staff WHERE organization_id = $1 AND member_id = $2`, [team.org_id, player.id]);
    await c.query(`UPDATE player_pool_members SET opted_out = true WHERE pool_id = $1 AND member_id = $2`, [team.pool_id, player.id]);
    await makeStaff(c);
    expect(await poolRow(c, player.id)).toEqual({ source: 'team', hidden: false, opted_out: true });
  }));

  it('9. after the one-time sweep, no staff member is missing from their pool', async () => {
    const missing = await executeSql(
      `SELECT os.member_id, pp.id AS pool_id
         FROM organization_staff os
         JOIN player_pools pp ON pp.owner_organization_id = os.organization_id AND pp.pool_type = 'organization'
         LEFT JOIN player_pool_members pm ON pm.pool_id = pp.id AND pm.member_id = os.member_id
        WHERE pm.id IS NULL OR pm.source = 'previous'`);
    expect(missing).toEqual([]);
  });
});
