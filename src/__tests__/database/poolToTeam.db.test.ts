// @vitest-environment jsdom
/**
 * @fileoverview Onboarding 2.6 (Ed 2026-12-22), Pool to team, through the
 * app's own supabase client signed in as seeded test users:
 *  - fetchOrgTeamsForPlacement: the organization's teams a pool member can be
 *    put on (season not finished, team still playing), with how full each is.
 *    Staff only.
 *  - addPoolMemberToTeam: staff add a pool member to a team; refusals for
 *    someone already on it, someone not in the pool, a team not playing, and
 *    a caller who isn't staff.
 *
 * Uses the seeded organization that has a team; the operator test user is
 * made its staff for the run. Everything made here is removed after.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { supabase } from '@/supabaseClient';
import { TEST_USERS, executeSql, requireSeed, closePostgresPool } from '@/test/dbTestUtils';
import { fetchOrgTeamsForPlacement } from '@/api/queries/playerPool';
import { addPoolMemberToTeam } from '@/api/mutations/playerPool';

async function signInAs(user: { email: string; password: string }) {
  await supabase.auth.signOut();
  const { error } = await supabase.auth.signInWithPassword({ email: user.email, password: user.password });
  if (error) throw new Error(`sign-in failed: ${error.message}`);
}

describe('Pool to team (real DB)', () => {
  let orgId: string;
  let teamId: string;
  let teamName: string;
  let byeTeamId: string;
  let finishedTeamId: string;
  let finishedSeasonId: string;
  let operator: string;
  let addedStaff = false;
  const members: string[] = [];

  async function placeholder(inPool: boolean): Promise<string> {
    const [m] = await executeSql(
      `INSERT INTO members (first_name, last_name, city, state) VALUES ('Pool', 'Placed', 'Testville', 'TX') RETURNING id`);
    members.push(m.id);
    if (inPool) {
      await executeSql(
        `INSERT INTO player_pool_members (pool_id, member_id, source)
         SELECT id, $2, 'invited' FROM player_pools WHERE owner_organization_id = $1 AND pool_type = 'organization'`,
        [orgId, m.id]);
    }
    return m.id;
  }

  beforeAll(async () => {
    const [team] = await executeSql(
      `SELECT t.id, t.team_name, t.season_id, t.league_id, l.organization_id
         FROM teams t JOIN leagues l ON l.id = t.league_id JOIN seasons s ON s.id = t.season_id
        WHERE s.status IN ('upcoming', 'scheduled', 'active') AND COALESCE(t.status, 'active') = 'active'
        ORDER BY t.id LIMIT 1`);
    requireSeed(team, 'a playing team in an unfinished season');
    ({ id: teamId, team_name: teamName, organization_id: orgId } = team);

    const [op] = await executeSql(
      `SELECT m.id FROM members m JOIN auth.users u ON u.id = m.user_id WHERE u.email = $1`, [TEST_USERS.operator.email]);
    requireSeed(op, 'the operator test user');
    operator = op.id;
    const inserted = await executeSql(
      `INSERT INTO organization_staff (organization_id, member_id, position) VALUES ($1, $2, 'admin')
       ON CONFLICT (organization_id, member_id) DO NOTHING RETURNING member_id`, [orgId, operator]);
    addedStaff = inserted.length > 0;

    const [bye] = await executeSql(
      `INSERT INTO teams (season_id, league_id, team_name, roster_size, status)
       VALUES ($1, $2, 'ZZ Placement Bye', 5, 'bye') RETURNING id`, [team.season_id, team.league_id]);
    byeTeamId = bye.id;
    const [season] = await executeSql(
      `INSERT INTO seasons (league_id, season_name, start_date, end_date, season_length, status)
       SELECT league_id, 'ZZ Finished Season', start_date, end_date, season_length, 'completed' FROM seasons WHERE id = $1
       RETURNING id`, [team.season_id]);
    finishedSeasonId = season.id;
    const [finished] = await executeSql(
      `INSERT INTO teams (season_id, league_id, team_name, roster_size) VALUES ($1, $2, 'ZZ Placement Finished', 5) RETURNING id`,
      [finishedSeasonId, team.league_id]);
    finishedTeamId = finished.id;
  });

  afterAll(async () => {
    await executeSql(`DELETE FROM team_players WHERE member_id = ANY($1)`, [members]);
    await executeSql(`DELETE FROM player_pool_members WHERE member_id = ANY($1)`, [members]);
    await executeSql(`DELETE FROM members WHERE id = ANY($1)`, [members]);
    await executeSql(`DELETE FROM teams WHERE id = ANY($1)`, [[byeTeamId, finishedTeamId]]);
    await executeSql(`DELETE FROM seasons WHERE id = $1`, [finishedSeasonId]);
    if (addedStaff) {
      await executeSql(`DELETE FROM organization_staff WHERE organization_id = $1 AND member_id = $2`, [orgId, operator]);
    }
    await supabase.auth.signOut();
    await closePostgresPool();
  });

  it("lists the organization's playing teams with how full they are; not a bye or a finished season", async () => {
    await signInAs(TEST_USERS.operator);
    const teams = await fetchOrgTeamsForPlacement(orgId);
    const ids = teams.map((t) => t.team_id);
    expect(ids).toContain(teamId);
    expect(ids).not.toContain(byeTeamId);
    expect(ids).not.toContain(finishedTeamId);

    const [counts] = await executeSql(
      `SELECT (SELECT count(*)::int FROM team_players WHERE team_id = $1) AS player_count, roster_size FROM teams WHERE id = $1`,
      [teamId]);
    expect(teams.find((t) => t.team_id === teamId)).toMatchObject({
      team_name: teamName, player_count: counts.player_count, roster_size: counts.roster_size,
    });
  });

  it('a non-staff player gets no teams', async () => {
    await signInAs(TEST_USERS.player);
    expect(await fetchOrgTeamsForPlacement(orgId)).toEqual([]);
  });

  it('staff put a pool member on a team; a second time says already on the team', async () => {
    await signInAs(TEST_USERS.operator);
    const m = await placeholder(true);
    expect(await addPoolMemberToTeam({ teamId, memberId: m })).toEqual({ ok: true, reason: 'added' });
    const rows = await executeSql(
      `SELECT status, is_captain FROM team_players WHERE team_id = $1 AND member_id = $2`, [teamId, m]);
    expect(rows).toEqual([{ status: 'active', is_captain: false }]);
    expect(await addPoolMemberToTeam({ teamId, memberId: m })).toEqual({ ok: false, reason: 'already_on_team' });
  });

  it('refuses someone not in the pool, a team not playing, and a caller who is not staff', async () => {
    await signInAs(TEST_USERS.operator);
    expect(await addPoolMemberToTeam({ teamId, memberId: await placeholder(false) }))
      .toEqual({ ok: false, reason: 'not_in_pool' });
    const inPool = await placeholder(true);
    expect(await addPoolMemberToTeam({ teamId: byeTeamId, memberId: inPool })).toEqual({ ok: false, reason: 'not_open' });
    expect(await addPoolMemberToTeam({ teamId: finishedTeamId, memberId: inPool })).toEqual({ ok: false, reason: 'not_open' });

    await signInAs(TEST_USERS.player);
    expect(await addPoolMemberToTeam({ teamId, memberId: inPool })).toEqual({ ok: false, reason: 'not_staff' });
    expect(await executeSql(`SELECT 1 FROM team_players WHERE member_id = $1`, [inPool])).toEqual([]);
  });
});
