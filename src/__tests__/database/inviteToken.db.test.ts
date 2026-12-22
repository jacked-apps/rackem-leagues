// @vitest-environment jsdom
/**
 * @fileoverview ensureInviteToken (supabase/functions/_shared/inviteToken.ts)
 * against the local database, with the service-role client send-invite uses.
 *
 * Saving a placeholder's email makes a pending invite with no team or inviter
 * (database trigger). When the captain then presses Email, that invite is
 * reused, and it must pick up the team, the inviter and a fresh 7-day expiry:
 * without them the claim page said "invited you to their team" (staging,
 * 2026-12-22) and an old invite's re-send emailed a link that had run out.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Pool } from 'pg';
import { closePostgresPool, createServiceClient, getPostgresPool, requireSeed } from '@/test/dbTestUtils';
import { ensureInviteToken } from '../../../supabase/functions/_shared/inviteToken';

interface TokenRow { token: string; team_id: string | null; invited_by_member_id: string | null; expires_at: Date }

describe('ensureInviteToken', () => {
  let pool: Pool;
  let teamId: string;
  let inviterId: string;
  const memberIds: string[] = [];
  const client = createServiceClient();
  const now = new Date('2030-01-01T12:00:00Z');
  const sevenDaysLater = new Date('2030-01-08T12:00:00Z').getTime();

  /** A placeholder (no account). With an email, the trigger gives it a pending invite. */
  async function placeholder(email: string | null) {
    const id = (await pool.query<{ id: string }>(
      `INSERT INTO members (first_name, last_name, city, state, email) VALUES ('Test', 'Newguy', 'Testville', 'TX', $1) RETURNING id`,
      [email])).rows[0].id;
    memberIds.push(id);
    return id;
  }

  async function tokensFor(memberId: string) {
    return (await pool.query<TokenRow>(
      `SELECT token, team_id, invited_by_member_id, expires_at FROM invite_tokens WHERE member_id = $1 AND status = 'pending'`,
      [memberId])).rows;
  }

  beforeAll(async () => {
    pool = getPostgresPool();
    const team = (await pool.query<{ id: string }>('SELECT id FROM teams LIMIT 1')).rows[0];
    requireSeed(team, 'a team in the local database');
    teamId = team.id;
    inviterId = await placeholder(null);
  });

  afterAll(async () => {
    await pool.query('DELETE FROM invite_tokens WHERE member_id = ANY($1)', [memberIds]);
    await pool.query('DELETE FROM members WHERE id = ANY($1)', [memberIds]);
    await closePostgresPool();
  });

  it('reuses the auto-made invite and fills in team, inviter and a fresh expiry', async () => {
    const memberId = await placeholder('test.newguy+reuse@example.com');
    const [auto] = await tokensFor(memberId);
    requireSeed(auto, 'the auto-invite trigger to make a pending invite');
    expect(auto.team_id).toBeNull();

    const result = await ensureInviteToken(client, {
      memberId, email: 'Test.Newguy+Reuse@example.com', teamId, invitedByMemberId: inviterId,
    }, now);

    expect(result).toEqual({ token: auto.token, reused: true });
    const after = await tokensFor(memberId);
    expect(after).toHaveLength(1);
    expect(after[0].team_id).toBe(teamId);
    expect(after[0].invited_by_member_id).toBe(inviterId);
    expect(after[0].expires_at.getTime()).toBe(sevenDaysLater);
  });

  it('makes a new invite when there is no pending one, and leaves other players alone', async () => {
    const other = await placeholder('someone.else+reuse@example.com');
    const [othersBefore] = await tokensFor(other);
    const memberId = await placeholder(null);

    const result = await ensureInviteToken(client, {
      memberId, email: 'fresh+invite@example.com', teamId, invitedByMemberId: inviterId,
    }, now);

    expect(result).toMatchObject({ reused: false });
    const [made] = await tokensFor(memberId);
    expect(made.token).toBe((result as { token: string }).token);
    expect(made.team_id).toBe(teamId);
    expect(made.expires_at.getTime()).toBe(sevenDaysLater);
    expect(await tokensFor(other)).toEqual([othersBefore]);
  });
});
