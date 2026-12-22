// @vitest-environment jsdom
/**
 * @fileoverview fetchInviteDetails against the local database: a valid invite
 * gives the placeholder's name and the address it was sent to (the claim page
 * fills these in); a used or unknown invite gives a reason and no email.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Pool } from 'pg';
import { getPostgresPool, closePostgresPool } from '@/test/dbTestUtils';
import { fetchInviteDetails } from '@/api/queries/inviteDetails';

describe('fetchInviteDetails', () => {
  let pool: Pool;
  const memberIds: string[] = [];

  beforeAll(() => { pool = getPostgresPool(); });
  afterAll(async () => {
    await pool.query('DELETE FROM invite_tokens WHERE member_id = ANY($1)', [memberIds]);
    await pool.query('DELETE FROM members WHERE id = ANY($1)', [memberIds]);
    await closePostgresPool();
  });

  /** A placeholder with no email (so the auto-invite trigger stays out) and one invite. */
  async function invite(status: string) {
    const m = (await pool.query<{ id: string }>(
      `INSERT INTO members (first_name, last_name, city, state) VALUES ('Robert', 'Lipham', 'Testville', 'TX') RETURNING id`)).rows[0].id;
    memberIds.push(m);
    return (await pool.query<{ token: string }>(
      `INSERT INTO invite_tokens (member_id, email, status) VALUES ($1, 'robert+invite@example.com', $2) RETURNING token`,
      [m, status])).rows[0].token;
  }

  it('a valid invite gives the name and the address it went to', async () => {
    const d = await fetchInviteDetails(await invite('pending'));
    expect(d).toMatchObject({ isValid: true, firstName: 'Robert', lastName: 'Lipham', email: 'robert+invite@example.com', errorMessage: null });
  });

  it('a used invite gives the reason and no email', async () => {
    const d = await fetchInviteDetails(await invite('claimed'));
    expect(d).toMatchObject({ isValid: false, email: null, errorMessage: 'This invite has already been used' });
  });

  it('an unknown token is invalid', async () => {
    const d = await fetchInviteDetails('00000000-0000-0000-0000-000000000000');
    expect(d).toMatchObject({ isValid: false, email: null });
  });
});
