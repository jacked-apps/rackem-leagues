/**
 * @fileoverview groupTeamsByOrg: teams under their organization in team order,
 * pool-only organizations after them, and a heading only links to a pool page
 * the player can actually open.
 */

import { describe, it, expect } from 'vitest';
import { groupTeamsByOrg, type TeamOrg } from './groupTeamsByOrg';
import type { MyPlayerPool } from '@/playerPool/types';

interface T { name: string; org: TeamOrg | null }

const tester: TeamOrg = { id: 'o1', name: 'Tester Org', poolId: 'p1', poolOpen: true };
const second: TeamOrg = { id: 'o2', name: 'Second Org', poolId: 'p2', poolOpen: false };

const team = (name: string, org: TeamOrg | null): T => ({ name, org });
const pool = (organizationId: string, organizationName: string, poolId: string): MyPlayerPool =>
  ({ organizationId, organizationName, poolId });

const run = (teams: T[], pools: MyPlayerPool[] = []) => groupTeamsByOrg(teams, (t) => t.org, pools);

describe('groupTeamsByOrg', () => {
  it('puts teams under their organization, in the order the teams came', () => {
    const groups = run([team('A', tester), team('C', second), team('B', tester)]);
    expect(groups.map((g) => g.organizationName)).toEqual(['Tester Org', 'Second Org']);
    expect(groups[0].teams.map((t) => t.name)).toEqual(['A', 'B']);
    expect(groups[1].teams.map((t) => t.name)).toEqual(['C']);
  });

  it('adds pool-only organizations after the ones with teams', () => {
    const groups = run([team('A', tester)], [pool('o9', 'Pool Only Org', 'p9')]);
    expect(groups.map((g) => g.organizationName)).toEqual(['Tester Org', 'Pool Only Org']);
    expect(groups[1]).toMatchObject({ poolId: 'p9', inPool: true, teams: [] });
  });

  it('does not repeat an organization the player has a team in and is in the pool of', () => {
    const groups = run([team('C', second)], [pool('o2', 'Second Org', 'p2')]);
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ inPool: true, poolId: 'p2' });
    // ...and the team stays under it (a pool-only heading must not replace it).
    expect(groups[0].teams.map((t) => t.name)).toEqual(['C']);
  });

  it('links an open pool, but not a closed pool the player is not in', () => {
    const groups = run([team('A', tester), team('C', second)]);
    expect(groups[0]).toMatchObject({ poolId: 'p1', inPool: false });
    expect(groups[1]).toMatchObject({ poolId: null, inPool: false });
  });

  it('drops a team with no organization', () => {
    expect(run([team('X', null)])).toEqual([]);
  });
});
