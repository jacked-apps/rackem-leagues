/**
 * @fileoverview Groups My Teams by organization (Ed, 2026-12-13).
 *
 * My Teams is the player's home base. Teams are listed under the organization
 * that runs their league, and organizations whose Player Pool the player is in
 * but has no team with yet get a heading of their own, so the player can
 * always find their way back to that organization's page (where Message and
 * "Remove me" live).
 *
 * Order: organizations with teams first, in the order their first team
 * appears (the team list is already newest season first); then pool-only
 * organizations, alphabetically.
 *
 * Pure: no React, no fetching, so it is tested on its own
 * (groupTeamsByOrg.test.ts).
 */

import type { MyPlayerPool } from '@/playerPool/types';

/** What grouping needs to know about a team's organization. */
export interface TeamOrg {
  id: string;
  name: string;
  /** The organization's pool, if it has one. */
  poolId: string | null;
  /** Whether the pool is open (its page can be found by anyone). */
  poolOpen: boolean;
}

/** One heading on My Teams. */
export interface OrgGroup<T> {
  organizationId: string;
  organizationName: string;
  /**
   * The pool page the heading opens, or null when the player can't open it
   * (a closed pool they aren't in shows "not found" to them).
   */
  poolId: string | null;
  /** The player is in this organization's Player Pool. */
  inPool: boolean;
  teams: T[];
}

/**
 * @param teams - The player's teams, already in display order
 * @param orgOf - Reads a team's organization (null for a team with none)
 * @param pools - The organization pools the player is in
 * @returns One group per organization; teams without an organization are dropped
 *
 * @example
 * groupTeamsByOrg(teams, (t) => t.org, pools)
 * // [{ organizationName: 'Tester Org', teams: [teamA, teamB], ... },
 * //  { organizationName: 'Pool Only Org', teams: [], inPool: true, ... }]
 */
export function groupTeamsByOrg<T>(
  teams: T[],
  orgOf: (team: T) => TeamOrg | null,
  pools: MyPlayerPool[],
): OrgGroup<T>[] {
  const poolByOrg = new Map(pools.map((p) => [p.organizationId, p]));
  const groups = new Map<string, OrgGroup<T>>();

  for (const team of teams) {
    const org = orgOf(team);
    if (!org) continue;
    let group = groups.get(org.id);
    if (!group) {
      const mine = poolByOrg.get(org.id);
      group = {
        organizationId: org.id,
        organizationName: org.name,
        // In the pool: its page always opens for them. Otherwise only an open
        // pool's page can be found.
        poolId: mine?.poolId ?? (org.poolOpen ? org.poolId : null),
        inPool: !!mine,
        teams: [],
      };
      groups.set(org.id, group);
    }
    group.teams.push(team);
  }

  // Pools come sorted by organization name, so these land alphabetically.
  for (const pool of pools) {
    if (groups.has(pool.organizationId)) continue;
    groups.set(pool.organizationId, {
      organizationId: pool.organizationId,
      organizationName: pool.organizationName,
      poolId: pool.poolId,
      inPool: true,
      teams: [],
    });
  }

  return [...groups.values()];
}
