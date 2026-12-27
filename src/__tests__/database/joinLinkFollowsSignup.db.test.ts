// @vitest-environment jsdom
/**
 * @fileoverview Joining a team by link, against the local Supabase
 * (Ed 2026-12-27). On staging a new player signed up from a team link, the
 * sign-in email's button lost the page, and no request was ever sent.
 *
 * Covers:
 *  - Signing up with the link's token on the account files the join request
 *    the moment they create their profile, with no Join tap.
 *  - No token (or a dead one): the profile is created and nothing is filed.
 *  - fetchMyJoinRequests: my waiting request with team and captain; a
 *    turned-down one until I dismiss it; never someone else's.
 *  - cancelMyJoinRequest: takes back my own waiting request only.
 */

import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { supabase } from '@/supabaseClient';
import { TEST_USERS, executeSql, closePostgresPool, requireSeed } from '@/test/dbTestUtils';
import { fetchMyJoinRequests, cancelMyJoinRequest } from '@/api/queries/myJoinRequests';
import { acknowledgeJoinRequest } from '@/api/queries/teamJoin';

describe('team link follows the sign-up (real DB)', () => {
  const stamp = Date.now();
  const emails: string[] = [];
  let teamId = '';
  let token = '';
  let captainName = '';

  beforeAll(async () => {
    // Our own team with room on the roster (seed rosters are full), captained
    // by a member who has an account.
    const [src] = await executeSql(`SELECT season_id, league_id FROM teams ORDER BY id LIMIT 1`);
    requireSeed(src, 'a team to copy the season and league from');
    const [cap] = await executeSql(
      `SELECT m.id, member_display_name(m.id) AS name FROM members m JOIN auth.users u ON u.id = m.user_id
        WHERE u.email = $1`, [TEST_USERS.captain.email]);
    requireSeed(cap, 'the captain test user\'s member row');
    captainName = cap.name;
    const [t] = await executeSql(
      `INSERT INTO teams (season_id, league_id, team_name, roster_size, captain_id)
       VALUES ($1, $2, 'ZZ Link Team', 8, $3) RETURNING id, join_token`, [src.season_id, src.league_id, cap.id]);
    teamId = t.id;
    token = t.join_token;
  });

  afterEach(async () => {
    await supabase.auth.signOut();
  });

  afterAll(async () => {
    await executeSql(`DELETE FROM team_join_requests WHERE team_id = $1`, [teamId]);
    await executeSql(`DELETE FROM members WHERE user_id IN (SELECT id FROM auth.users WHERE email = ANY($1))`, [emails]);
    await executeSql(`DELETE FROM auth.users WHERE email = ANY($1)`, [emails]);
    await executeSql(`DELETE FROM teams WHERE id = $1`, [teamId]);
    await closePostgresPool();
  });

  /** A brand-new account (signed in on the app client), with or without a join token. */
  async function newPlayer(tag: string, joinToken?: string): Promise<{ userId: string; memberId: string }> {
    const email = `join-${tag}-${stamp}@test.com`;
    emails.push(email);
    const { data, error } = await supabase.auth.signUp({
      email,
      password: 'join-pass-1',
      options: joinToken ? { data: { join_token: joinToken } } : undefined,
    });
    if (error || !data.user) throw new Error(error?.message ?? 'no user');
    // The profile form's insert, as the player.
    const { data: m, error: mErr } = await supabase
      .from('members')
      .insert({ user_id: data.user.id, first_name: 'Link', last_name: tag, city: 'Testville', state: 'TX', email })
      .select('id')
      .single();
    if (mErr) throw new Error(mErr.message);
    return { userId: data.user.id, memberId: m.id };
  }

  it('signing up from the link files the request as soon as the profile exists', async () => {
    const { userId, memberId } = await newPlayer('auto', token);
    const rows = await executeSql(
      `SELECT status, requested_member_id FROM team_join_requests WHERE team_id = $1 AND requested_by_user_id = $2`,
      [teamId, userId]);
    expect(rows).toEqual([{ status: 'pending', requested_member_id: memberId }]);

    // And the player sees it waiting, with the team and captain.
    const mine = await fetchMyJoinRequests();
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({
      status: 'pending', teamId, teamName: 'ZZ Link Team', captainName, captainHasAccount: true,
    });
  });

  it('no token, or a dead one: the profile is made and nothing is filed', async () => {
    const plain = await newPlayer('plain');
    const dead = await newPlayer('dead', '00000000-0000-4000-8000-000000000000');
    const rows = await executeSql(
      `SELECT 1 FROM team_join_requests WHERE requested_by_user_id = ANY($1)`, [[plain.userId, dead.userId]]);
    expect(rows).toEqual([]);
    expect(await fetchMyJoinRequests()).toEqual([]);
  });

  it('cancel takes back only my own waiting request', async () => {
    const first = await newPlayer('cancel-a', token);
    const [theirs] = await executeSql(
      `SELECT id FROM team_join_requests WHERE requested_by_user_id = $1`, [first.userId]);
    await supabase.auth.signOut();

    await newPlayer('cancel-b', token);
    const [mine] = await fetchMyJoinRequests();
    expect(await cancelMyJoinRequest(theirs.id)).toBe(false);
    expect(await cancelMyJoinRequest(mine.requestId)).toBe(true);
    expect(await fetchMyJoinRequests()).toEqual([]);

    const [other] = await executeSql(`SELECT status FROM team_join_requests WHERE id = $1`, [theirs.id]);
    expect(other.status).toBe('pending');
  });

  it('a turned-down request shows until I dismiss it', async () => {
    await newPlayer('declined', token);
    const [req] = await fetchMyJoinRequests();
    await executeSql(
      `UPDATE team_join_requests SET status = 'rejected', resolved_at = now() WHERE id = $1`, [req.requestId]);
    expect((await fetchMyJoinRequests()).map((r) => r.status)).toEqual(['rejected']);
    await acknowledgeJoinRequest(req.requestId);
    expect(await fetchMyJoinRequests()).toEqual([]);
  });
});
