// @vitest-environment jsdom
/**
 * @fileoverview Real-database tests for the Player Pool query and mutation
 * modules (src/api/queries/playerPool.ts, src/api/mutations/playerPool.ts;
 * top list: supabase/migrations/20261208170216_top_player_pools.sql),
 * through the app's own supabase client, signed in as seeded test users.
 *
 * The operator test user is staff of a seeded organization. A second
 * organization (owned by the captain test user) is created for the run and
 * deleted after: its pool is the one the operator must NOT get back.
 * Expected values come from the plan's rules
 * (docs/plans/2026-12-01-001-feat-player-pool-plan.md).
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { supabase } from '@/supabaseClient';
import { TEST_USERS, executeSql, requireSeed, closePostgresPool } from '@/test/dbTestUtils';
import {
  fetchOrganizationPlayerPool,
  fetchPlayerPoolMembers,
  fetchPublicPlayerPool,
  searchPlayerPools,
  fetchTopPlayerPools,
} from '@/api/queries/playerPool';
import {
  joinPlayerPool, leavePlayerPool, sendPlayerPoolHello, setPlayerPoolOpen, setPoolMember,
} from '@/api/mutations/playerPool';

const ORG_NAME = 'Pooltest Queries Org';
const OTHER_ORG_NAME = 'Pooltest Queries Other Org';

/** A throwaway organization; its creator becomes its owner. */
async function createOrg(name: string, createdBy: string): Promise<string> {
  const [row] = await executeSql(
    `INSERT INTO organizations (organization_name, organization_address, organization_city, organization_state,
       organization_zip_code, organization_email, organization_phone, stripe_customer_id, payment_method_id,
       card_last4, card_brand, expiry_month, expiry_year, billing_zip, created_by)
     VALUES ($1, '1 Main', 'Mesa', 'AZ', '85201', 'o@x.local', '5550000', 'c', 'p', '4242', 'visa', 1, 2030, '85201', $2)
     RETURNING id`, [name, createdBy]);
  return row.id;
}

async function signInAs(user: { email: string; password: string }) {
  await supabase.auth.signOut();
  const { error } = await supabase.auth.signInWithPassword({ email: user.email, password: user.password });
  if (error) throw new Error(`sign-in failed: ${error.message}`);
}

describe('Player Pool queries + mutations (real DB)', () => {
  let orgId: string;
  let orgName: string;
  let otherOrgId: string;
  let playerMemberId: string;

  beforeAll(async () => {
    const [operator] = await executeSql(
      `SELECT m.id FROM members m JOIN auth.users u ON u.id = m.user_id WHERE u.email = $1`, [TEST_USERS.operator.email]);
    requireSeed(operator, 'the operator test user');
    // Creating an organization makes its creator the owner (existing trigger).
    orgName = ORG_NAME;
    orgId = await createOrg(ORG_NAME, operator.id);
    const [player] = await executeSql(
      `SELECT m.id FROM members m JOIN auth.users u ON u.id = m.user_id WHERE u.email = $1`, [TEST_USERS.player.email]);
    requireSeed(player, 'the player test user');
    playerMemberId = player.id;
    const [captain] = await executeSql(
      `SELECT m.id FROM members m JOIN auth.users u ON u.id = m.user_id WHERE u.email = $1`, [TEST_USERS.captain.email]);
    requireSeed(captain, 'the captain test user');
    otherOrgId = await createOrg(OTHER_ORG_NAME, captain.id);
  });

  afterAll(async () => {
    await executeSql(`DELETE FROM organizations WHERE id = ANY($1)`, [[orgId, otherOrgId]]);
    await supabase.auth.signOut();
    await closePostgresPool();
  });

  it('staff get their own pool, and nothing for an organization they are not staff of', async () => {
    await signInAs(TEST_USERS.operator);
    const mine = await fetchOrganizationPlayerPool(orgId);
    expect(mine).toMatchObject({ isOpen: true });
    expect(mine?.poolId).toMatch(/^[0-9a-f-]{36}$/);
    expect(await fetchOrganizationPlayerPool(otherOrgId)).toBeNull();
  });

  it('search finds the open organization by name; closing it removes it from search', async () => {
    await signInAs(TEST_USERS.operator);
    const pool = (await fetchOrganizationPlayerPool(orgId))!;
    expect((await searchPlayerPools(orgName)).map((r) => r.poolId)).toContain(pool.poolId);
    expect(await setPlayerPoolOpen(pool.poolId, false)).toEqual({ ok: true, reason: 'saved' });
    expect((await searchPlayerPools(orgName)).map((r) => r.poolId)).not.toContain(pool.poolId);
    // The link still opens a closed pool.
    expect((await fetchPublicPlayerPool({ token: pool.joinToken }))?.owner_name).toBe(orgName);
    await setPlayerPoolOpen(pool.poolId, true);
  });

  it('the starting list ranks open organizations by leagues running, and skips closed ones', async () => {
    // 30 and 29 running leagues put both test orgs above anything seeded, so
    // the order is the rule's, not the seed's. The finished league must NOT count.
    const addLeagues = (org: string, n: number, status: string) => executeSql(
      `INSERT INTO leagues (organization_id, game_type, day_of_week, league_start_date, status)
       SELECT $1, 'nine_ball', 'sunday', '2026-12-06', $3 FROM generate_series(1, $2)`, [org, n, status]);
    await addLeagues(orgId, 30, 'active');
    await addLeagues(orgId, 1, 'completed');
    await addLeagues(otherOrgId, 29, 'active');
    await signInAs(TEST_USERS.operator);
    const pool = (await fetchOrganizationPlayerPool(orgId))!;

    const top = await fetchTopPlayerPools();
    expect(top.slice(0, 2).map((p) => [p.ownerName, p.leagueCount]))
      .toEqual([[ORG_NAME, 30], [OTHER_ORG_NAME, 29]]);
    expect(top[0]).toMatchObject({ poolId: pool.poolId, city: 'Mesa', state: 'AZ' });
    expect(top.length).toBeLessThanOrEqual(10);

    await setPlayerPoolOpen(pool.poolId, false);
    expect((await fetchTopPlayerPools()).map((p) => p.ownerName)).not.toContain(ORG_NAME);
    await setPlayerPoolOpen(pool.poolId, true);
    await executeSql(`DELETE FROM leagues WHERE organization_id = ANY($1)`, [[orgId, otherOrgId]]);
  });

  it('a player joins by link, staff see and hide them, and the player can leave', async () => {
    await signInAs(TEST_USERS.operator);
    const pool = (await fetchOrganizationPlayerPool(orgId))!;

    await signInAs(TEST_USERS.player);
    expect(await setPlayerPoolOpen(pool.poolId, false)).toEqual({ ok: false, reason: 'not_allowed' });
    expect(await joinPlayerPool({ poolId: pool.poolId, token: pool.joinToken, nights: ['sunday'], lookingFor: 'need_team' }))
      .toEqual({ ok: true, reason: 'joined' });
    expect((await fetchPublicPlayerPool({ poolId: pool.poolId }))?.me).toMatchObject({ nights: ['sunday'], in_pool: true });
    expect(await fetchPlayerPoolMembers(pool.poolId)).toBeNull();

    await signInAs(TEST_USERS.operator);
    expect(await setPoolMember({ poolId: pool.poolId, memberId: playerMemberId, hidden: true })).toEqual({ ok: true, reason: 'saved' });
    const me = (await fetchPlayerPoolMembers(pool.poolId))!.find((m) => m.member_id === playerMemberId);
    expect(me).toMatchObject({ source: 'invited', hidden: true, looking_for: 'need_team' });

    await signInAs(TEST_USERS.player);
    expect(await leavePlayerPool(pool.poolId)).toEqual({ ok: true, reason: 'left' });
    expect((await fetchPublicPlayerPool({ poolId: pool.poolId }))?.me).toMatchObject({ opted_out: true, in_pool: false });
  });

  it('a player picks a running league and games, then the "I joined" message reaches the operator', async () => {
    const [lg] = await executeSql(
      `INSERT INTO leagues (organization_id, game_type, day_of_week, league_start_date, status)
       VALUES ($1, 'eight_ball', 'tuesday', '2026-12-08', 'active') RETURNING id`, [orgId]);
    await signInAs(TEST_USERS.operator);
    const pool = (await fetchOrganizationPlayerPool(orgId))!;

    await signInAs(TEST_USERS.player);
    expect(await joinPlayerPool({ poolId: pool.poolId, token: null })).toEqual({ ok: true, reason: 'joined' });
    const page = (await fetchPublicPlayerPool({ poolId: pool.poolId }))!;
    expect(page.leagues).toEqual([{ id: lg.id, day_of_week: 'tuesday', game_type: 'eight_ball', division: null }]);
    expect(page.me).toMatchObject({ in_pool: true, hello_sent: false, games: [], league_ids: [] });

    await joinPlayerPool({ poolId: pool.poolId, token: null, leagueIds: [lg.id], games: ['nine_ball'] });
    expect(await sendPlayerPoolHello(pool.poolId)).toMatchObject({ ok: true, reason: 'sent' });
    expect((await fetchPublicPlayerPool({ poolId: pool.poolId }))?.me)
      .toMatchObject({ hello_sent: true, games: ['nine_ball'], league_ids: [lg.id] });

    const msgs = await executeSql(
      `SELECT m.content FROM messages m
       JOIN conversation_participants cp ON cp.conversation_id = m.conversation_id
       JOIN members op ON op.id = cp.user_id JOIN auth.users u ON u.id = op.user_id
       WHERE m.sender_id = $1 AND u.email = $2 AND m.content LIKE '%' || $3 || '%'`,
      [playerMemberId, TEST_USERS.operator.email, ORG_NAME]);
    expect(msgs.map((m) => m.content)).toEqual(
      [`Hi! I just joined the ${ORG_NAME} Player Pool.\nLeagues: Tuesday 8-ball\nGames: 9-ball`]);

    await executeSql(`DELETE FROM messages WHERE sender_id = $1 AND content LIKE '%' || $2 || '%'`, [playerMemberId, ORG_NAME]);
    await executeSql(`DELETE FROM player_pool_members WHERE pool_id = $1`, [pool.poolId]);
    await executeSql(`DELETE FROM leagues WHERE id = $1`, [lg.id]);
  });
});
