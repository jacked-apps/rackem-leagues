// @vitest-environment jsdom
/**
 * @fileoverview The Player Picker's search (`searchPlayers` →
 * `search_players`, supabase/migrations/20261229173006) against the local DB,
 * through the app's own call, signed in.
 *
 * Proves:
 *   1. Pool scope finds a placeholder in that organization's pool, and NOT
 *      someone who left it, nor someone only in another organization's pool.
 *   2. All scope finds registered players and never placeholders.
 *   3. "First Last" matches, and a player number matches.
 *
 * Rows are committed (supabase-js can't see an open transaction) and removed
 * afterwards.
 */
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { supabase } from '@/supabaseClient';
import { executeSql, requireSeed, TEST_USERS, closePostgresPool } from '@/test/dbTestUtils';
import { searchPlayers } from '@/api/queries/playerSearch';

const ids = (rows: { id: string }[]) => rows.map((r) => r.id);

describe('searchPlayers', () => {
  let orgId: string;
  let otherOrgPoolId: string | null = null;
  const made: string[] = [];
  let inPool: { id: string; n: number };
  let left: string;
  let otherOrgOnly: string;
  let registered: { id: string; first_name: string; last_name: string };

  /** A placeholder member (no account) named Pickertest <first>. */
  async function placeholder(first: string) {
    const [m] = await executeSql(
      `INSERT INTO members (first_name, last_name, city, state, user_id) VALUES ($1, 'Pickertest', 'Mesa', 'AZ', NULL)
       RETURNING id, system_player_number AS n`, [first]);
    made.push(m.id);
    return m as { id: string; n: number };
  }
  const putInPool = (poolId: string, memberId: string, optedOut = false) => executeSql(
    `INSERT INTO player_pool_members (pool_id, member_id, source, opted_out) VALUES ($1, $2, 'prospect', $3)`,
    [poolId, memberId, optedOut]);

  beforeAll(async () => {
    const [pool] = await executeSql(
      `SELECT id, owner_organization_id AS org FROM player_pools WHERE pool_type = 'organization' ORDER BY created_at LIMIT 1`);
    requireSeed(pool, 'an organization Player Pool');
    orgId = pool.org;
    inPool = await placeholder('Inpool');
    left = (await placeholder('Leftpool')).id;
    otherOrgOnly = (await placeholder('Elsewhere')).id;
    await putInPool(pool.id, inPool.id);
    await putInPool(pool.id, left, true);
    // A second organization, so "only in another organization's pool" is real.
    const [owner] = await executeSql(
      `SELECT m.id FROM members m JOIN auth.users u ON u.id = m.user_id WHERE u.email = $1`, [TEST_USERS.player.email]);
    const [org] = await executeSql(
      `INSERT INTO organizations (organization_name, organization_address, organization_city, organization_state,
         organization_zip_code, organization_email, organization_phone, stripe_customer_id, payment_method_id,
         card_last4, card_brand, expiry_month, expiry_year, billing_zip, created_by)
       VALUES ('Pickertest Other Org', '1 Main', 'Mesa', 'AZ', '85201', 'o@x.local', '5550000', 'c', 'p', '4242', 'visa', 1, 2030, '85201', $1)
       RETURNING id`, [owner.id]);
    const [p2] = await executeSql(`SELECT id FROM player_pools WHERE owner_organization_id = $1`, [org.id]);
    otherOrgPoolId = p2.id;
    await putInPool(p2.id, otherOrgOnly);
    [registered] = await executeSql(
      `SELECT m.id, m.first_name, m.last_name FROM members m JOIN auth.users u ON u.id = m.user_id WHERE u.email = $1`,
      [TEST_USERS.captain.email]);
    const { error } = await supabase.auth.signInWithPassword(TEST_USERS.captain);
    if (error) throw new Error(error.message);
  });

  afterAll(async () => {
    await executeSql(`DELETE FROM player_pool_members WHERE member_id = ANY($1)`, [made]);
    await executeSql(`DELETE FROM members WHERE id = ANY($1)`, [made]);
    if (otherOrgPoolId) {
      await executeSql(`DELETE FROM organizations WHERE id = (SELECT owner_organization_id FROM player_pools WHERE id = $1)`, [otherOrgPoolId]);
    }
    await supabase.auth.signOut();
    await closePostgresPool();
  });

  it('1. pool: finds its placeholder; not someone who left, nor another organization\'s', async () => {
    const found = ids(await searchPlayers({ query: 'Pickertest', scope: 'pool', organizationId: orgId }));
    expect(found).toEqual([inPool.id]);
  });

  it('2. all: registered players only, never placeholders', async () => {
    expect(await searchPlayers({ query: 'Pickertest', scope: 'all', organizationId: null })).toEqual([]);
    const found = await searchPlayers({ query: registered.last_name, scope: 'all', organizationId: null });
    expect(ids(found)).toContain(registered.id);
    expect(found.every((p) => p.user_id !== null)).toBe(true);
  });

  it('3. "first last" and a player number both match', async () => {
    expect(ids(await searchPlayers({ query: 'Inpool Pickertest', scope: 'pool', organizationId: orgId }))).toEqual([inPool.id]);
    expect(ids(await searchPlayers({ query: String(inPool.n), scope: 'pool', organizationId: orgId }))).toEqual([inPool.id]);
  });
});
