// @vitest-environment jsdom
/**
 * @fileoverview Real-database tests for what My Teams groups by (Ed,
 * 2026-12-13): `fetchMyPlayerPools` (src/api/queries/playerPool.ts) and the
 * organization now carried on `getPlayerTeams` (src/api/queries/teams.ts).
 *
 * Three throwaway organizations are made for the run (each gets its pool from
 * the existing new-organization trigger) and deleted after, which cascades to
 * their leagues, teams and pool rows. Expected values come from the rule "in a
 * pool = joined and not removed themselves; a 'previous' row is not in"
 * (same as the pool page's me.in_pool), plus (Ed 2026-12-28) "being put on a
 * team puts a registered player in its organization's pool".
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { randomUUID } from 'crypto';
import { TEST_USERS, executeSql, requireSeed, closePostgresPool } from '@/test/dbTestUtils';
import { fetchMyPlayerPools } from '@/api/queries/playerPool';
import { getPlayerTeams } from '@/api/queries/teams';

/** A throwaway organization; returns its id and its pool's id. */
async function createOrg(name: string, createdBy: string): Promise<{ orgId: string; poolId: string }> {
  const [row] = await executeSql(
    `INSERT INTO organizations (organization_name, organization_address, organization_city, organization_state,
       organization_zip_code, organization_email, organization_phone, stripe_customer_id, payment_method_id,
       card_last4, card_brand, expiry_month, expiry_year, billing_zip, created_by)
     VALUES ($1, '1 Main', 'Mesa', 'AZ', '85201', 'o@x.local', '5550000', 'c', 'p', '4242', 'visa', 1, 2030, '85201', $2)
     RETURNING id`, [name, createdBy]);
  const [pool] = await executeSql(
    `SELECT id FROM player_pools WHERE owner_organization_id = $1 AND pool_type = 'organization'`, [row.id]);
  requireSeed(pool, `the pool made for ${name}`);
  return { orgId: row.id, poolId: pool.id };
}

/** A pool row for a member, as the app would leave it. */
async function poolRow(poolId: string, memberId: string, source: string, optedOut = false) {
  await executeSql(
    `INSERT INTO player_pool_members (pool_id, member_id, source, opted_out) VALUES ($1, $2, $3, $4)`,
    [poolId, memberId, source, optedOut]);
}

describe('My Teams organizations (real DB)', () => {
  let player: string;
  let other: string;
  let joined: { orgId: string; poolId: string };
  let left: { orgId: string; poolId: string };
  let previous: { orgId: string; poolId: string };
  let pastOnly: { orgId: string; poolId: string };

  beforeAll(async () => {
    const [p] = await executeSql(
      `SELECT m.id FROM members m JOIN auth.users u ON u.id = m.user_id WHERE u.email = $1`, [TEST_USERS.player.email]);
    requireSeed(p, 'the player test user');
    player = p.id;
    const [o] = await executeSql(
      `SELECT m.id FROM members m JOIN auth.users u ON u.id = m.user_id WHERE u.email = $1`, [TEST_USERS.operator.email]);
    requireSeed(o, 'the operator test user');
    other = o.id;

    joined = await createOrg('Mytest Joined Org', other);
    left = await createOrg('Mytest Left Org', other);
    previous = await createOrg('Mytest Previous Org', other);
    pastOnly = await createOrg('Mytest Past Only Org', other);
    await poolRow(joined.poolId, player, 'prospect');
    await poolRow(left.poolId, player, 'invited', true);
    await poolRow(previous.poolId, player, 'previous');
    // Played there once, never joined, not on a team there now: not in.
    await poolRow(pastOnly.poolId, player, 'previous');
    // Someone else in the left org's pool: never the player's.
    await poolRow(left.poolId, other, 'prospect');

    // A team for the player in the "previous" org (closed pool). Being put on
    // the team turns their 'previous' row into 'team': they're in it now.
    await executeSql(`UPDATE player_pools SET is_open = false WHERE id = $1`, [previous.poolId]);
    const leagueId = randomUUID();
    const seasonId = randomUUID();
    const teamId = randomUUID();
    await executeSql(`INSERT INTO leagues (id, organization_id, game_type, day_of_week, league_start_date)
      VALUES ($1, $2, 'eight_ball', 'tuesday', '2026-12-01')`, [leagueId, previous.orgId]);
    await executeSql(`INSERT INTO seasons (id, league_id, season_name, start_date, end_date, season_length)
      VALUES ($1, $2, 'Mytest Season', '2026-12-01', '2027-03-01', 12)`, [seasonId, leagueId]);
    await executeSql(`INSERT INTO teams (id, season_id, league_id, captain_id, team_name, roster_size)
      VALUES ($1, $2, $3, $4, 'Mytest Team', 5)`, [teamId, seasonId, leagueId, player]);
    await executeSql(`INSERT INTO team_players (team_id, season_id, member_id, is_captain) VALUES ($1, $2, $3, true)`, [teamId, seasonId, player]);
  });

  afterAll(async () => {
    await executeSql(`DELETE FROM organizations WHERE id = ANY($1)`, [[joined?.orgId, left?.orgId, previous?.orgId, pastOnly?.orgId]]);
    await closePostgresPool();
  });

  it('lists the pools the player joined and has not left, and the ones they play in', async () => {
    const mine = (await fetchMyPlayerPools(player)).filter((p) => p.organizationName.startsWith('Mytest'));
    expect(mine).toEqual([
      { poolId: joined.poolId, organizationId: joined.orgId, organizationName: 'Mytest Joined Org' },
      { poolId: previous.poolId, organizationId: previous.orgId, organizationName: 'Mytest Previous Org' },
    ]);
  });

  it('does not list a pool for someone who is not in it', async () => {
    const theirs = (await fetchMyPlayerPools(other)).filter((p) => p.organizationName.startsWith('Mytest'));
    expect(theirs.map((p) => p.organizationName)).toEqual(['Mytest Left Org']);
  });

  it("a team carries its league's organization and that organization's pool", async () => {
    const teams = (await getPlayerTeams(player)) as unknown as {
      teams: { team_name: string; season: { league: { organization: {
        id: string; organization_name: string; player_pools: { id: string; pool_type: string; is_open: boolean }[];
      } } } };
    }[];
    const team = teams.find((t) => t.teams.team_name === 'Mytest Team');
    requireSeed(team, 'the team made for this test');
    expect(team!.teams.season.league.organization).toEqual({
      id: previous.orgId,
      organization_name: 'Mytest Previous Org',
      player_pools: [{ id: previous.poolId, pool_type: 'organization', is_open: false }],
    });
  });
});
