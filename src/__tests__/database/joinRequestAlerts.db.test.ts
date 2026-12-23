/**
 * @fileoverview Join request alerts (onboarding 2.2) against the local DB:
 * supabase/migrations/20261223000039_join_request_alerts.sql.
 *
 * Rule (Ed, 2026-12-22): a new join request arrives as a direct message FROM
 * the player to the team's captain. The league operator's staff hear about
 * it only when the captain has no account yet (nobody on the team could
 * approve it). The request itself must never fail because an alert did.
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

/** Messages the joiner sent into a 2-person conversation with `memberId`. */
async function dmsTo(c: PoolClient, joinerMember: string, memberId: string): Promise<string[]> {
  const res = await c.query<{ content: string }>(
    `SELECT m.content
       FROM messages m
       JOIN conversation_participants cp ON cp.conversation_id = m.conversation_id
      WHERE m.sender_id = $1 AND cp.user_id = $2 AND cp.left_at IS NULL`,
    [joinerMember, memberId],
  );
  return res.rows.map((r) => r.content);
}

async function request(c: PoolClient, f: OnboardingFixture, joinerUser: string, joinerMember: string, claimed?: string) {
  await c.query(
    `INSERT INTO team_join_requests (team_id, requested_by_user_id, requested_member_id, claimed_member_id)
     VALUES ($1, $2, $3, $4)`,
    [f.teamId, joinerUser, joinerMember, claimed ?? null],
  );
}

describe('join request alerts', () => {
  let f: OnboardingFixture | null = null;
  let joiner: { id: string; user_id: string };
  let teamName: string;

  beforeAll(async () => {
    f = await createOnboardingFixture({ captain: 'placeholder' });
    const rows = await executeSql(
      `SELECT m.id, m.user_id FROM members m
        WHERE m.user_id IS NOT NULL AND m.id NOT IN ($1, $2)
          AND NOT EXISTS (SELECT 1 FROM team_players tp WHERE tp.team_id = $3 AND tp.member_id = m.id)
        ORDER BY m.id LIMIT 1`,
      [f.staffMemberId, f.onTeamMemberId, f.teamId],
    );
    requireSeed(rows[0], 'a registered member who is not on the fixture team and not its staff');
    joiner = rows[0];
    teamName = (await executeSql('SELECT team_name FROM teams WHERE id = $1', [f.teamId]))[0].team_name;
  });

  afterAll(async () => {
    await destroyOnboardingFixture(f);
  });

  it('a captain with an account gets a DM from the player, and the staff do not', async () => {
    await inTx(async (c) => {
      // The registered player on the team becomes captain.
      await c.query('UPDATE teams SET captain_id = $1 WHERE id = $2', [f!.onTeamMemberId, f!.teamId]);
      await request(c, f!, joiner.user_id, joiner.id);

      expect(await dmsTo(c, joiner.id, f!.onTeamMemberId)).toEqual([
        `Hi! I just asked to join ${teamName}. You can approve or decline me on My Teams, under Join requests.`,
      ]);
      expect(await dmsTo(c, joiner.id, f!.staffMemberId)).toEqual([]);
    });
  });

  it('a placeholder captain (no account): the staff get the DM instead, saying it is up to them', async () => {
    await inTx(async (c) => {
      await request(c, f!, joiner.user_id, joiner.id);

      const toStaff = await dmsTo(c, joiner.id, f!.staffMemberId);
      expect(toStaff).toHaveLength(1);
      expect(toStaff[0]).toMatch(new RegExp(`^Hi! I just asked to join ${teamName} \\(.+\\)\\. The captain doesn't have an account yet, so it's up to you`));
      expect(await dmsTo(c, joiner.id, f!.captainMemberId)).toEqual([]);
    });
  });

  it('a claim names the spot', async () => {
    await inTx(async (c) => {
      await c.query('UPDATE teams SET captain_id = $1 WHERE id = $2', [f!.onTeamMemberId, f!.teamId]);
      const spot = f!.placeholderMemberIds[0];
      const spotName = (await c.query('SELECT member_display_name($1) AS n', [spot])).rows[0].n;
      await request(c, f!, joiner.user_id, joiner.id, spot);

      expect((await dmsTo(c, joiner.id, f!.onTeamMemberId))[0]).toContain(`join ${teamName} as ${spotName}.`);
    });
  });

  it('between blocked people: no message, but the request is still filed', async () => {
    await inTx(async (c) => {
      await c.query('UPDATE teams SET captain_id = $1 WHERE id = $2', [f!.onTeamMemberId, f!.teamId]);
      await c.query('INSERT INTO blocked_users (blocker_id, blocked_id) VALUES ($1, $2)', [f!.onTeamMemberId, joiner.id]);
      await request(c, f!, joiner.user_id, joiner.id);

      const filed = await c.query(`SELECT 1 FROM team_join_requests WHERE team_id = $1 AND requested_member_id = $2 AND status = 'pending'`, [f!.teamId, joiner.id]);
      expect(filed.rowCount).toBe(1);
      expect(await dmsTo(c, joiner.id, f!.onTeamMemberId)).toEqual([]);
    });
  });
});
