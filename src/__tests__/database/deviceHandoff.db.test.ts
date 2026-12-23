// @vitest-environment jsdom
/**
 * @fileoverview Device Handoff (onboarding 3.3) against the local Supabase:
 * a player makes their account on the captain's phone. The captain must
 * still be the one signed in afterwards (the old sign-up swapped the session,
 * because the local project, like any without email confirmation, returns a
 * session from signUp). The new account takes over the placeholder; an email
 * that's taken, or a spot already claimed, is refused in words.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { supabase } from '@/supabaseClient';
import { TEST_USERS, executeSql, closePostgresPool } from '@/test/dbTestUtils';
import { createHandoffAccount } from '@/api/mutations/deviceHandoff';

describe('createHandoffAccount (real DB)', () => {
  const placeholders: string[] = [];
  const emails: string[] = [];
  const stamp = Date.now();

  async function placeholder(): Promise<string> {
    const [m] = await executeSql(
      `INSERT INTO members (first_name, last_name, city, state) VALUES ('Hand', 'Off', 'Testville', 'TX') RETURNING id`);
    placeholders.push(m.id);
    return m.id;
  }

  beforeAll(async () => {
    const { error } = await supabase.auth.signInWithPassword(TEST_USERS.player);
    if (error) throw new Error(error.message);
  });

  afterAll(async () => {
    await executeSql(`DELETE FROM members WHERE id = ANY($1)`, [placeholders]);
    await executeSql(`DELETE FROM auth.users WHERE email = ANY($1)`, [emails]);
    await supabase.auth.signOut();
    await closePostgresPool();
  });

  it('the captain stays signed in, and the new account takes over the placeholder', async () => {
    const playerId = await placeholder();
    const email = `handoff-${stamp}@test.com`;
    emails.push(email);

    const { userId } = await createHandoffAccount({ playerId, email, password: 'handoff-pass-1' });

    const { data } = await supabase.auth.getUser();
    expect(data.user?.email).toBe(TEST_USERS.player.email);
    const [row] = await executeSql(`SELECT user_id, email FROM members WHERE id = $1`, [playerId]);
    expect(row).toEqual({ user_id: userId, email });
  });

  it('an email that already has an account is refused in words', async () => {
    const playerId = await placeholder();
    await expect(createHandoffAccount({ playerId, email: TEST_USERS.operator.email, password: 'whatever-1' }))
      .rejects.toThrow('That email already has an account. Send them an invite instead, and they can sign in with it.');
    const [row] = await executeSql(`SELECT user_id FROM members WHERE id = $1`, [playerId]);
    expect(row.user_id).toBeNull();
  });

  it('a spot someone already claimed is refused, not silently skipped', async () => {
    const playerId = await placeholder();
    const first = `handoff-a-${stamp}@test.com`;
    const second = `handoff-b-${stamp}@test.com`;
    emails.push(first, second);
    const { userId } = await createHandoffAccount({ playerId, email: first, password: 'handoff-pass-1' });
    await expect(createHandoffAccount({ playerId, email: second, password: 'handoff-pass-2' }))
      .rejects.toThrow('Account created, but someone already claimed this player. Contact support.');
    const [row] = await executeSql(`SELECT user_id FROM members WHERE id = $1`, [playerId]);
    expect(row.user_id).toBe(userId);
  });
});
