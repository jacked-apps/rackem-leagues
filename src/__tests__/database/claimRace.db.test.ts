/**
 * @fileoverview Two claims of the same placeholder at the same moment (Ed
 * 2026-12-29): the merge locks the placeholder, so they take turns
 * (supabase/migrations/20261229194634). Uses two real connections.
 *
 *   1. The first claim is still running: the second waits for it.
 *      The first fails (rolls back): the second then goes through.
 *   2. The first claim finishes: the second finds the placeholder gone and
 *      stops with "not found", having changed nothing.
 *
 * Test 2 commits a real merge; it's undone and every row it made removed.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { PoolClient } from 'pg';
import { executeSql, getPostgresPool, requireSeed, TEST_USERS, closePostgresPool } from '@/test/dbTestUtils';

describe('claiming one placeholder twice at once', () => {
  let team: { id: string; season_id: string; org_id: string };
  let poolRowsBefore: string[] = [];
  let first: string;
  let second: string;
  let ph: string;

  const member = async (email: string) => {
    const [m] = await executeSql(`SELECT m.id FROM members m JOIN auth.users u ON u.id = m.user_id WHERE u.email = $1`, [email]);
    requireSeed(m, email);
    return m.id as string;
  };

  beforeAll(async () => {
    first = await member(TEST_USERS.player.email);
    second = await member(TEST_USERS.captain.email);
    const [t] = await executeSql(
      `SELECT t.id, t.season_id, l.organization_id AS org_id FROM teams t
         JOIN seasons s ON s.id = t.season_id AND s.status = 'active'
         JOIN leagues l ON l.id = t.league_id
        WHERE NOT EXISTS (SELECT 1 FROM team_players tp WHERE tp.team_id = t.id AND tp.member_id = ANY($1))
        LIMIT 1`, [[first, second]]);
    requireSeed(t, 'an active team neither test player is on');
    team = t;
    // Pool rows the two players already had, so cleanUp removes only what a
    // merge moved onto them (the placeholder's pool row goes to the winner).
    const had = await executeSql(
      `SELECT id FROM player_pool_members WHERE member_id = ANY($1)`, [[first, second]]);
    poolRowsBefore = had.map((r) => r.id as string);
  });

  /** A fresh placeholder on the team (committed; removed in cleanUp). */
  async function newPlaceholder() {
    const [m] = await executeSql(
      `INSERT INTO members (first_name, last_name, city, state, user_id, organization_id)
       VALUES ('Racetest', 'Placeholder', 'Mesa', 'AZ', NULL, $1) RETURNING id`, [team.org_id]);
    await executeSql(`INSERT INTO team_players (team_id, member_id, season_id) VALUES ($1, $2, $3)`, [team.id, m.id, team.season_id]);
    return m.id as string;
  }

  /** Undo everything a test left, even when part of it fails (a leftover
   *  team row breaks other tests' seed lookups). */
  async function cleanUp() {
    await executeSql(`DELETE FROM player_pool_members WHERE member_id = ANY($1) AND NOT (id = ANY($2))`, [[first, second], poolRowsBefore]);
    await executeSql(`DELETE FROM team_players WHERE team_id = $1 AND member_id = ANY($2)`, [team.id, [ph, first, second]]);
    await executeSql(`DELETE FROM placeholder_audit_log WHERE placeholder_member_id = $1`, [ph]).catch(() => undefined);
    await executeSql(`DELETE FROM archived_placeholders WHERE placeholder_member_id = $1`, [ph]);
    await executeSql(`DELETE FROM player_pool_members WHERE member_id = $1`, [ph]);
    await executeSql(`DELETE FROM members WHERE id = $1`, [ph]);
  }

  afterAll(async () => {
    await closePostgresPool();
  });

  /** Start a claim in its own transaction; returns the merge's result row. */
  const claim = (c: PoolClient, target: string) =>
    c.query(`SELECT * FROM merge_placeholder_into_member_v2($1, $2, $2, 'lo_initiated', $3)`, [ph, target, team.org_id])
      .then((r) => r.rows[0] as { success: boolean; error_message: string | null; archive_id: string | null });

  const tick = (ms: number) => new Promise((r) => setTimeout(r, ms));

  it('1. the second waits for the first; when the first fails, the second goes through', async () => {
    ph = await newPlaceholder();
    const a = await getPostgresPool().connect();
    const b = await getPostgresPool().connect();
    try {
      await a.query('BEGIN');
      await b.query('BEGIN');
      expect((await claim(a, first)).success).toBe(true);
      let secondDone = false;
      const pending = claim(b, second).then((r) => { secondDone = true; return r; });
      await tick(400);
      expect(secondDone).toBe(false); // waiting on the first
      await a.query('ROLLBACK');
      const r = await pending;
      expect(r).toMatchObject({ success: true, error_message: null });
      await b.query('ROLLBACK');
    } finally {
      a.release();
      b.release();
      await cleanUp();
    }
  });

  it('2. when the first finishes, the second finds the placeholder already claimed', async () => {
    ph = await newPlaceholder();
    const a = await getPostgresPool().connect();
    const b = await getPostgresPool().connect();
    let archive: string | null = null;
    try {
      await a.query('BEGIN');
      await b.query('BEGIN');
      const won = await claim(a, first);
      expect(won.success).toBe(true);
      archive = won.archive_id;
      const pending = claim(b, second);
      await tick(200);
      await a.query('COMMIT');
      expect(await pending).toMatchObject({ success: false, error_message: 'Placeholder member not found' });
      await b.query('ROLLBACK');
      // The second claim changed nothing: they aren't on the team.
      const [n] = await executeSql(`SELECT count(*)::int AS n FROM team_players WHERE team_id = $1 AND member_id = $2`, [team.id, second]);
      expect(n.n).toBe(0);
    } finally {
      a.release();
      b.release();
      try {
        if (archive) await executeSql(`SELECT * FROM undo_merge_placeholder($1, $2, $3)`, [archive, team.org_id, first]);
      } finally {
        await cleanUp();
      }
    }
  });
});
