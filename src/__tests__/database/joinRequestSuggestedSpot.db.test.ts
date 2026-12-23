/**
 * @fileoverview Onboarding 2.4 (Ed 2026-12-22) against the local DB:
 * supabase/migrations/20261223004614_join_request_suggested_spot.sql.
 *
 * Rule: a join request's card picks the open spot (no account yet) the player
 * most likely is, so the approver can't make a duplicate by tapping Add:
 *   1. the spot they chose when asking,
 *   2. else a spot whose saved email is theirs,
 *   3. else the ONLY spot with their first and last name.
 * Two spots with the same name suggest nothing (a guess could merge the wrong
 * person). Spots with an account, or on another team, never count.
 *
 * Each case runs in a transaction and rolls back.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { PoolClient } from 'pg';
import { executeSql, getPostgresPool, requireSeed } from '@/test/dbTestUtils';
import {
  createOnboardingFixture,
  destroyOnboardingFixture,
  type OnboardingFixture,
} from '@/test/onboardingFixtures';

interface Joiner { member: string; user: string; first: string; last: string; email: string }

async function inTx(fn: (c: PoolClient) => Promise<void>): Promise<void> {
  const c = await getPostgresPool().connect();
  try {
    await c.query('BEGIN');
    await fn(c);
  } finally {
    await c.query('ROLLBACK');
    c.release();
  }
}

describe('join_request_suggested_spot', () => {
  let f: OnboardingFixture;
  let joiner: Joiner;
  let otherTeam: string;

  beforeAll(async () => {
    f = await createOnboardingFixture({ captain: 'placeholder' });
    const rows = await executeSql(
      `SELECT m.id AS member, m.user_id AS user, m.first_name AS first, m.last_name AS last,
              lower(trim(COALESCE(m.email, u.email))) AS email
         FROM members m JOIN auth.users u ON u.id = m.user_id
        WHERE m.id NOT IN ($1, $2) AND m.first_name <> '' AND m.last_name <> ''
          AND COALESCE(m.email, u.email) IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM team_players tp WHERE tp.team_id = $3 AND tp.member_id = m.id)
        ORDER BY m.id LIMIT 1`,
      [f.onTeamMemberId, f.staffMemberId, f.teamId],
    );
    const found = rows[0] as Joiner | undefined;
    requireSeed(found, 'a registered member with a name and email, not on the fixture team');
    joiner = found;
    const team = await executeSql(`SELECT id FROM teams WHERE id <> $1 ORDER BY id LIMIT 1`, [f.teamId]);
    const other = team[0]?.id as string | undefined;
    requireSeed(other, 'a second team');
    otherTeam = other;
  });
  afterAll(async () => { await destroyOnboardingFixture(f); });

  const [openA, openB] = [0, 1];

  async function ask(c: PoolClient, claimed?: string): Promise<{ member_id: string; reason: string } | null> {
    const r = await c.query<{ id: string }>(
      `INSERT INTO team_join_requests (team_id, requested_by_user_id, requested_member_id, claimed_member_id)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [f.teamId, joiner.user, joiner.member, claimed ?? null],
    );
    const s = await c.query(`SELECT * FROM join_request_suggested_spot($1)`, [r.rows[0].id]);
    return s.rows[0] ?? null;
  }

  async function nameSpot(c: PoolClient, id: string, first: string, last: string) {
    await c.query(`UPDATE members SET first_name = $2, last_name = $3 WHERE id = $1`, [id, first, last]);
  }

  it('the spot they chose wins, even over a name match elsewhere on the roster', async () => {
    await inTx(async (c) => {
      await nameSpot(c, f.placeholderMemberIds[openB], joiner.first, joiner.last);
      expect(await ask(c, f.placeholderMemberIds[openA])).toEqual({ member_id: f.placeholderMemberIds[openA], reason: 'chosen' });
    });
  });

  it('a spot with their email, ignoring case and spaces', async () => {
    await inTx(async (c) => {
      await c.query(`UPDATE members SET email = $2 WHERE id = $1`, [f.placeholderMemberIds[openB], `  ${joiner.email.toUpperCase()} `]);
      expect(await ask(c)).toEqual({ member_id: f.placeholderMemberIds[openB], reason: 'email' });
    });
  });

  it('the only spot with their first and last name (the captain spot counts)', async () => {
    await inTx(async (c) => {
      await nameSpot(c, f.captainMemberId, joiner.first.toUpperCase(), ` ${joiner.last} `);
      expect(await ask(c)).toEqual({ member_id: f.captainMemberId, reason: 'name' });
    });
  });

  it('two spots with their name: no guess', async () => {
    await inTx(async (c) => {
      await nameSpot(c, f.placeholderMemberIds[openA], joiner.first, joiner.last);
      await nameSpot(c, f.placeholderMemberIds[openB], joiner.first, joiner.last);
      expect(await ask(c)).toBeNull();
    });
  });

  it('a same-name player who already has an account, or a same-name spot on another team, is not suggested', async () => {
    await inTx(async (c) => {
      await nameSpot(c, f.onTeamMemberId, joiner.first, joiner.last);
      const elsewhere = (await c.query<{ id: string }>(
        `INSERT INTO members (first_name, last_name, city, state) VALUES ($1, $2, 'Testville', 'TX') RETURNING id`,
        [joiner.first, joiner.last])).rows[0].id;
      await c.query(
        `INSERT INTO team_players (team_id, member_id, season_id) SELECT id, $2, season_id FROM teams WHERE id = $1`,
        [otherTeam, elsewhere]);
      expect(await ask(c)).toBeNull();
    });
  });

  it("the approver's feed carries the suggestion", async () => {
    await inTx(async (c) => {
      await nameSpot(c, f.placeholderMemberIds[openA], joiner.first, joiner.last);
      await ask(c);
      await c.query(`SELECT set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: f.staffUserId })]);
      const feed = (await c.query(`SELECT get_join_requests_for_approver() AS f`)).rows[0].f as Array<Record<string, unknown>>;
      const mine = feed.find((r) => r.team_id === f.teamId);
      expect(mine).toMatchObject({
        suggested_member_id: f.placeholderMemberIds[openA],
        suggested_reason: 'name',
        suggested_name: `${joiner.first} ${joiner.last}`, // no nickname on the spot: first + last
      });
    });
  });
});
