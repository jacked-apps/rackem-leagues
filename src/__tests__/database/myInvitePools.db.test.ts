// @vitest-environment jsdom
/**
 * @fileoverview Invite a Friend (Ed 2026-12-22): fetchMyInvitePools
 * (src/api/queries/playerPool.ts, RPC get_my_invite_pools in
 * supabase/migrations/20261223015749_my_invite_pools.sql) through the app's
 * own supabase client, signed in as seeded test users.
 *
 * Rule: a player gets every organization they belong to (on its staff, in
 * its Player Pool and not opted out, or on a team in its leagues), each with
 * its pool's join token. Never an organization they only asked not to be
 * contacted by, or one they have no tie to.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { supabase } from '@/supabaseClient';
import { TEST_USERS, executeSql, requireSeed, closePostgresPool } from '@/test/dbTestUtils';
import { fetchMyInvitePools } from '@/api/queries/playerPool';

/** A throwaway organization; its creator becomes its owner (staff). */
async function createOrg(name: string, createdBy: string): Promise<string> {
  const [row] = await executeSql(
    `INSERT INTO organizations (organization_name, organization_address, organization_city, organization_state,
       organization_zip_code, organization_email, organization_phone, stripe_customer_id, payment_method_id,
       card_last4, card_brand, expiry_month, expiry_year, billing_zip, created_by)
     VALUES ($1, '1 Main', 'Mesa', 'AZ', '85201', 'o@x.local', '5550000', 'c', 'p', '4242', 'visa', 1, 2030, '85201', $2)
     RETURNING id`, [name, createdBy]);
  return row.id;
}

async function memberOf(email: string): Promise<string> {
  const [row] = await executeSql(
    `SELECT m.id FROM members m JOIN auth.users u ON u.id = m.user_id WHERE u.email = $1`, [email]);
  requireSeed(row, `the ${email} test user`);
  return row.id;
}

async function poolOf(orgId: string): Promise<{ id: string; join_token: string }> {
  const [row] = await executeSql(
    `SELECT id, join_token FROM player_pools WHERE owner_organization_id = $1 AND pool_type = 'organization'`, [orgId]);
  requireSeed(row, 'the organization pool (created with the organization)');
  return row;
}

async function signInAs(user: { email: string; password: string }) {
  await supabase.auth.signOut();
  const { error } = await supabase.auth.signInWithPassword({ email: user.email, password: user.password });
  if (error) throw new Error(`sign-in failed: ${error.message}`);
}

describe('fetchMyInvitePools (real DB)', () => {
  let inPoolOrg: string;   // operator owns it; player joined its pool
  let optedOutOrg: string; // captain owns it; player asked not to be contacted
  let teamOrg: string;     // a seeded organization where the player is put on a team
  let teamPlayerRow: string;

  beforeAll(async () => {
    const operator = await memberOf(TEST_USERS.operator.email);
    const captain = await memberOf(TEST_USERS.captain.email);
    const player = await memberOf(TEST_USERS.player.email);

    inPoolOrg = await createOrg('Invitetest In Pool Org', operator);
    optedOutOrg = await createOrg('Invitetest Opted Out Org', captain);
    await executeSql(
      `INSERT INTO player_pool_members (pool_id, member_id, source) VALUES ($1, $2, 'invited')`,
      [(await poolOf(inPoolOrg)).id, player]);
    await executeSql(
      `INSERT INTO player_pool_members (pool_id, member_id, source, opted_out) VALUES ($1, $2, 'invited', true)`,
      [(await poolOf(optedOutOrg)).id, player]);

    const [team] = await executeSql(
      `SELECT t.id, t.season_id, l.organization_id FROM teams t JOIN leagues l ON l.id = t.league_id
        WHERE l.organization_id NOT IN ($1, $2) AND t.season_id IS NOT NULL ORDER BY t.id LIMIT 1`,
      [inPoolOrg, optedOutOrg]);
    requireSeed(team, 'a seeded team with a season');
    teamOrg = team.organization_id;
    const [tp] = await executeSql(
      `INSERT INTO team_players (team_id, member_id, season_id) VALUES ($1, $2, $3) RETURNING id`,
      [team.id, player, team.season_id]);
    teamPlayerRow = tp.id;
  });

  afterAll(async () => {
    await executeSql(`DELETE FROM team_players WHERE id = $1`, [teamPlayerRow]);
    await executeSql(`DELETE FROM organizations WHERE id = ANY($1)`, [[inPoolOrg, optedOutOrg]]);
    await supabase.auth.signOut();
    await closePostgresPool();
  });

  it("a player gets the pool they joined and their team's organization, each with its link token; not the one they opted out of", async () => {
    await signInAs(TEST_USERS.player);
    const mine = await fetchMyInvitePools();
    const byOrg = new Map(mine.map((p) => [p.organizationId, p]));

    const pool = await poolOf(inPoolOrg);
    expect(byOrg.get(inPoolOrg)).toEqual({
      poolId: pool.id,
      organizationId: inPoolOrg,
      organizationName: 'Invitetest In Pool Org',
      joinToken: pool.join_token,
    });
    expect(byOrg.get(teamOrg)?.joinToken).toBe((await poolOf(teamOrg)).join_token);
    expect(byOrg.has(optedOutOrg)).toBe(false);
  });

  it("staff get their organization; not one they have no tie to", async () => {
    await signInAs(TEST_USERS.operator);
    const ids = (await fetchMyInvitePools()).map((p) => p.organizationId);
    expect(ids).toContain(inPoolOrg);
    expect(ids).not.toContain(optedOutOrg);
  });
});
