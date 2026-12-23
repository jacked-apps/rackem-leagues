/**
 * @fileoverview Onboarding 2.3 (Ed 2026-12-22): a captain who joins through
 * their own email invite becomes the team's captain directly, with no join
 * request to approve. The invite link ends in claim-placeholder, which calls
 * merge_placeholder_into_member_v2 as 'invite_accept'; this checks that call
 * hands the team's captaincy to the new account and files no request.
 *
 * Runs in a transaction and rolls back.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { PoolClient } from 'pg';
import { getPostgresPool, requireSeed } from '@/test/dbTestUtils';
import {
  createOnboardingFixture,
  destroyOnboardingFixture,
  type OnboardingFixture,
} from '@/test/onboardingFixtures';

describe('captain claims their spot through their invite', () => {
  let f: OnboardingFixture;

  beforeAll(async () => { f = await createOnboardingFixture({ captain: 'placeholder' }); });
  afterAll(async () => { await destroyOnboardingFixture(f); });

  it('the new account becomes the captain, and no join request is filed', async () => {
    const c: PoolClient = await getPostgresPool().connect();
    try {
      await c.query('BEGIN');
      // A real captain is on their own roster (is_captain); the fixture only sets teams.captain_id.
      await c.query(
        `INSERT INTO team_players (team_id, member_id, season_id, is_captain)
         SELECT id, captain_id, season_id, true FROM teams WHERE id = $1`,
        [f.teamId],
      );
      // A registered player with no tie to this team: the captain's new account.
      const account = (await c.query<{ id: string }>(
        `SELECT m.id FROM members m
          WHERE m.user_id IS NOT NULL AND m.id NOT IN ($1, $2)
            AND NOT EXISTS (SELECT 1 FROM team_players tp WHERE tp.member_id = m.id AND tp.team_id = $3)
          ORDER BY m.id LIMIT 1`,
        [f.onTeamMemberId, f.staffMemberId, f.teamId],
      )).rows[0]?.id;
      requireSeed(account, 'a registered member who is not on the fixture team');

      const merge = (await c.query<{ success: boolean; error_message: string | null }>(
        `SELECT * FROM merge_placeholder_into_member_v2($1, $2, $2, 'invite_accept', $3)`,
        [f.captainMemberId, account, f.organizationId],
      )).rows[0];
      expect(merge.error_message).toBeNull();
      expect(merge.success).toBe(true);

      const team = (await c.query<{ captain_id: string }>(`SELECT captain_id FROM teams WHERE id = $1`, [f.teamId])).rows[0];
      expect(team.captain_id).toBe(account);
      const roster = await c.query<{ is_captain: boolean }>(
        `SELECT is_captain FROM team_players WHERE team_id = $1 AND member_id = $2`, [f.teamId, account]);
      expect(roster.rows).toEqual([{ is_captain: true }]);
      const requests = await c.query(`SELECT 1 FROM team_join_requests WHERE team_id = $1`, [f.teamId]);
      expect(requests.rowCount).toBe(0);
    } finally {
      await c.query('ROLLBACK');
      c.release();
    }
  });
});
