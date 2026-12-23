// @vitest-environment jsdom
/**
 * @fileoverview Onboarding 2.5 (Ed 2026-12-22), invites from any screen,
 * against the local DB:
 *  - findInviteOrganization (supabase/functions/_shared/inviteOrganization.ts):
 *    the organization a no-team invite names. The placeholder's own
 *    organization wins; else the organization of a team it plays on; else none.
 *  - add_invited_member_to_org_pool (migration *_invite_from_anywhere.sql):
 *    accepting a no-team invite puts the player in that organization's Player
 *    Pool as 'invited'; a 'previous' or opted-out row becomes a real member.
 *  - createInviteToken (src/api/mutations/createInviteToken.ts), "Invite
 *    Only": a pending invite with or without a team.
 *
 * The second organization is made for the run (CI's seed has only one) and
 * deleted after.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Pool } from 'pg';
import { closePostgresPool, createServiceClient, getPostgresPool, requireSeed } from '@/test/dbTestUtils';
import { findInviteOrganization } from '../../../supabase/functions/_shared/inviteOrganization';
import { createInviteToken } from '@/api/mutations/createInviteToken';

describe('invites from any screen', () => {
  let pool: Pool;
  const client = createServiceClient();
  const members: string[] = [];
  const teamRows: string[] = [];
  let ownOrg: { id: string; name: string; poolId: string };
  let team: { id: string; season_id: string; organization_id: string; organization_name: string };
  let createdOrg: string;
  let inviter: string;

  async function placeholder(organizationId: string | null = null): Promise<string> {
    const id = (await pool.query<{ id: string }>(
      `INSERT INTO members (first_name, last_name, city, state, organization_id)
       VALUES ('Anywhere', 'Invite', 'Testville', 'TX', $1) RETURNING id`, [organizationId])).rows[0].id;
    members.push(id);
    return id;
  }

  beforeAll(async () => {
    pool = getPostgresPool();
    const [t] = (await pool.query(
      `SELECT t.id, t.season_id, o.id AS organization_id, o.organization_name
         FROM teams t JOIN leagues l ON l.id = t.league_id JOIN organizations o ON o.id = l.organization_id
        WHERE t.season_id IS NOT NULL ORDER BY t.id LIMIT 1`)).rows;
    requireSeed(t, 'a team with a season in an organization');
    team = t;
    // A second organization of our own (its Player Pool is made with it).
    const [creator] = (await pool.query(`SELECT id FROM members WHERE user_id IS NOT NULL ORDER BY id LIMIT 1`)).rows;
    requireSeed(creator, 'a registered member to own the test organization');
    const [org] = (await pool.query(
      `INSERT INTO organizations (organization_name, organization_address, organization_city, organization_state,
         organization_zip_code, organization_email, organization_phone, stripe_customer_id, payment_method_id,
         card_last4, card_brand, expiry_month, expiry_year, billing_zip, created_by)
       VALUES ('Anywhere Invite Org', '1 Main', 'Mesa', 'AZ', '85201', 'o@x.local', '5550000', 'c', 'p', '4242', 'visa', 1, 2030, '85201', $1)
       RETURNING id`, [creator.id])).rows;
    createdOrg = org.id;
    const [o] = (await pool.query(
      `SELECT o.id, o.organization_name AS name, p.id AS "poolId"
         FROM organizations o JOIN player_pools p ON p.owner_organization_id = o.id AND p.pool_type = 'organization'
        WHERE o.id = $1`, [createdOrg])).rows;
    requireSeed(o, 'the test organization\'s Player Pool (made with the organization)');
    ownOrg = o;
    inviter = creator.id;
  });

  afterAll(async () => {
    await pool.query('DELETE FROM team_players WHERE id = ANY($1)', [teamRows]);
    await pool.query('DELETE FROM invite_tokens WHERE member_id = ANY($1)', [members]);
    await pool.query('DELETE FROM player_pool_members WHERE member_id = ANY($1)', [members]);
    await pool.query('DELETE FROM members WHERE id = ANY($1)', [members]);
    await pool.query('DELETE FROM organizations WHERE id = $1', [createdOrg]);
    await closePostgresPool();
  });

  describe('findInviteOrganization', () => {
    it("the placeholder's own organization wins over its team's", async () => {
      const m = await placeholder(ownOrg.id);
      const tp = (await pool.query<{ id: string }>(
        `INSERT INTO team_players (team_id, member_id, season_id) VALUES ($1, $2, $3) RETURNING id`,
        [team.id, m, team.season_id])).rows[0].id;
      teamRows.push(tp);
      expect(await findInviteOrganization(client, m)).toEqual({ id: ownOrg.id, name: ownOrg.name });
    });

    it("no organization of its own: the organization of a team it plays on", async () => {
      const m = await placeholder();
      const tp = (await pool.query<{ id: string }>(
        `INSERT INTO team_players (team_id, member_id, season_id) VALUES ($1, $2, $3) RETURNING id`,
        [team.id, m, team.season_id])).rows[0].id;
      teamRows.push(tp);
      expect(await findInviteOrganization(client, m)).toEqual({ id: team.organization_id, name: team.organization_name });
    });

    it('neither: null', async () => {
      expect(await findInviteOrganization(client, await placeholder())).toBeNull();
    });
  });

  describe('add_invited_member_to_org_pool', () => {
    async function row(memberId: string) {
      return (await pool.query(
        `SELECT source, opted_out FROM player_pool_members WHERE pool_id = $1 AND member_id = $2`,
        [ownOrg.poolId, memberId])).rows;
    }
    const add = async (memberId: string) =>
      (await pool.query<{ ok: boolean }>(`SELECT add_invited_member_to_org_pool($1, $2) AS ok`, [memberId, ownOrg.id])).rows[0].ok;

    it("a new player joins the organization's pool as invited", async () => {
      const m = await placeholder();
      expect(await add(m)).toBe(true);
      expect(await row(m)).toEqual([{ source: 'invited', opted_out: false }]);
    });

    it('a past player who had opted out becomes an invited member again', async () => {
      const m = await placeholder();
      await pool.query(
        `INSERT INTO player_pool_members (pool_id, member_id, source, opted_out) VALUES ($1, $2, 'previous', true)`,
        [ownOrg.poolId, m]);
      await add(m);
      expect(await row(m)).toEqual([{ source: 'invited', opted_out: false }]);
    });

    it('someone who found the pool in search keeps that source', async () => {
      const m = await placeholder();
      await pool.query(`INSERT INTO player_pool_members (pool_id, member_id, source) VALUES ($1, $2, 'prospect')`, [ownOrg.poolId, m]);
      await add(m);
      expect(await row(m)).toEqual([{ source: 'prospect', opted_out: false }]);
    });
  });

  describe('createInviteToken (Invite Only)', () => {
    const tokenRow = async (memberId: string) =>
      (await pool.query(
        `SELECT team_id, invited_by_member_id, email, status FROM invite_tokens WHERE member_id = $1`, [memberId])).rows;

    it('with no team: a pending invite to the organization, address lowercased', async () => {
      const m = await placeholder(ownOrg.id);
      const r = await createInviteToken({ memberId: m, email: ' Robert@Example.com ', invitedByMemberId: inviter });
      expect('token' in r).toBe(true);
      expect(await tokenRow(m)).toEqual([{ team_id: null, invited_by_member_id: inviter, email: 'robert@example.com', status: 'pending' }]);
    });

    it('from a team: the invite carries the team', async () => {
      const m = await placeholder();
      await createInviteToken({ memberId: m, email: 'robert@example.com', teamId: team.id, invitedByMemberId: inviter });
      expect((await tokenRow(m))[0]).toMatchObject({ team_id: team.id });
    });
  });
});
