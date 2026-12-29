// @vitest-environment jsdom
/**
 * @fileoverview "My player code" (Ed 2026-12-28/29) against the local DB, through
 * the app's own calls (src/api/queries/playerCode.ts):
 *   - a player opens a code; a captain who scans it gets exactly that player,
 *     and so does a second person scanning the same open code;
 *   - a code only works for its purpose (add_to_team);
 *   - opening again makes a NEW code, and the old one stops working;
 *   - hiding (close) erases it;
 *   - a code older than 30 minutes stops working (the closed-tab backstop);
 *   - a made-up code finds nobody.
 *
 * Migration: supabase/migrations/20261229194634_player_codes_with_purpose.sql. Each test
 * leaves no code behind (the player's row is erased after).
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { supabase } from '@/supabaseClient';
import { TEST_USERS, executeSql, requireSeed, closePostgresPool } from '@/test/dbTestUtils';
import { closeMyPlayerCode, openMyPlayerCode, resolvePlayerCode } from '@/api/queries/playerCode';

async function signInAs(user: { email: string; password: string }) {
  await supabase.auth.signOut();
  const { error } = await supabase.auth.signInWithPassword({ email: user.email, password: user.password });
  if (error) throw new Error(`sign-in failed: ${error.message}`);
}

describe('player codes (real DB)', () => {
  let player: { id: string; first_name: string; last_name: string };

  beforeAll(async () => {
    const [row] = await executeSql(
      `SELECT m.id, m.first_name, m.last_name FROM members m JOIN auth.users u ON u.id = m.user_id WHERE u.email = $1`,
      [TEST_USERS.player.email]);
    requireSeed(row, 'the player@test.com test user');
    player = row;
  });

  afterAll(async () => {
    await executeSql(`DELETE FROM player_codes WHERE member_id = $1`, [player.id]);
    await supabase.auth.signOut();
    await closePostgresPool();
  });

  it('a captain scanning an open code gets exactly that player', async () => {
    await signInAs(TEST_USERS.player);
    const code = await openMyPlayerCode();

    await signInAs(TEST_USERS.captain);
    const found = await resolvePlayerCode(code);
    expect(found).toMatchObject({ id: player.id, first_name: player.first_name, last_name: player.last_name });

    // Anyone may scan an open code: a second person gets the same player.
    await signInAs(TEST_USERS.operator);
    expect((await resolvePlayerCode(code))?.id).toBe(player.id);
  });

  it('a code only works for the purpose it was opened for', async () => {
    await signInAs(TEST_USERS.player);
    const code = await openMyPlayerCode('add_to_team');
    await signInAs(TEST_USERS.captain);
    expect(await resolvePlayerCode(code, 'some_other_purpose' as 'add_to_team')).toBeNull();
    expect((await resolvePlayerCode(code, 'add_to_team'))?.id).toBe(player.id);
  });

  it('opening again makes a new code; the old one stops working', async () => {
    await signInAs(TEST_USERS.player);
    const first = await openMyPlayerCode();
    const second = await openMyPlayerCode();
    expect(second).not.toBe(first);

    await signInAs(TEST_USERS.captain);
    expect(await resolvePlayerCode(first)).toBeNull();
    expect((await resolvePlayerCode(second))?.id).toBe(player.id);
  });

  it('hiding the code erases it', async () => {
    await signInAs(TEST_USERS.player);
    const code = await openMyPlayerCode();
    await closeMyPlayerCode();
    const [left] = await executeSql(`SELECT count(*)::int AS n FROM player_codes WHERE member_id = $1`, [player.id]);
    expect(left.n).toBe(0);

    await signInAs(TEST_USERS.captain);
    expect(await resolvePlayerCode(code)).toBeNull();
  });

  it('a code left open more than 30 minutes stops working; just under still works', async () => {
    await signInAs(TEST_USERS.player);
    const code = await openMyPlayerCode();
    await signInAs(TEST_USERS.captain);

    await executeSql(`UPDATE player_codes SET created_at = now() - interval '29 minutes' WHERE code = $1`, [code]);
    expect((await resolvePlayerCode(code))?.id).toBe(player.id);

    await executeSql(`UPDATE player_codes SET created_at = now() - interval '31 minutes' WHERE code = $1`, [code]);
    expect(await resolvePlayerCode(code)).toBeNull();
  });

  it('a made-up code finds nobody', async () => {
    await signInAs(TEST_USERS.captain);
    expect(await resolvePlayerCode('00000000-0000-4000-8000-000000000000')).toBeNull();
  });
});
