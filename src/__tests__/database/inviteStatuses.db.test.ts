// @vitest-environment jsdom
/**
 * @fileoverview fetchInviteStatuses (src/api/hooks/useInviteStatuses.ts)
 * against the local database. The invite dialog builds the player's personal
 * Share link / QR from the returned token, so each player must get THEIR
 * newest invite's token, and nobody else's.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Pool } from 'pg';
import { closePostgresPool, getPostgresPool } from '@/test/dbTestUtils';
import { fetchInviteStatuses } from '@/api/hooks/useInviteStatuses';

describe('fetchInviteStatuses', () => {
  let pool: Pool;
  const memberIds: string[] = [];

  /** A placeholder with no email, so the auto-invite trigger stays out. */
  async function placeholder() {
    const id = (await pool.query<{ id: string }>(
      `INSERT INTO members (first_name, last_name, city, state) VALUES ('Share', 'Link', 'Testville', 'TX') RETURNING id`)).rows[0].id;
    memberIds.push(id);
    return id;
  }

  async function invite(memberId: string, email: string, status: string, createdAt: string) {
    return (await pool.query<{ token: string }>(
      `INSERT INTO invite_tokens (member_id, email, status, created_at) VALUES ($1, $2, $3, $4) RETURNING token`,
      [memberId, email, status, createdAt])).rows[0].token;
  }

  beforeAll(() => { pool = getPostgresPool(); });
  afterAll(async () => {
    await pool.query('DELETE FROM invite_tokens WHERE member_id = ANY($1)', [memberIds]);
    await pool.query('DELETE FROM members WHERE id = ANY($1)', [memberIds]);
    await closePostgresPool();
  });

  it("returns each player's newest invite with its token, and leaves out players not asked about", async () => {
    const asked = await placeholder();
    const other = await placeholder();
    await invite(asked, 'old+share@example.com', 'cancelled', '2026-12-01T00:00:00Z');
    const newest = await invite(asked, 'new+share@example.com', 'pending', '2026-12-20T00:00:00Z');
    await invite(other, 'other+share@example.com', 'pending', '2026-12-21T00:00:00Z');

    const statuses = await fetchInviteStatuses([asked]);

    expect([...statuses.keys()]).toEqual([asked]);
    expect(statuses.get(asked)).toMatchObject({ status: 'pending', email: 'new+share@example.com', token: newest });
  });
});
