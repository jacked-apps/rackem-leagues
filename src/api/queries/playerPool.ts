/**
 * @fileoverview Read queries for the Player Pool. Most wrap one SECURITY
 * DEFINER RPC (supabase/migrations/20261202011544_player_pool_public_rpcs.sql
 * and 20261202011645_player_pool_staff_rpcs.sql); the RPCs decide what each
 * caller may see. Plan: docs/plans/2026-12-01-001-feat-player-pool-plan.md.
 */

import { supabase } from '@/supabaseClient';
import type { InvitePool, MyPlayerPool, PlacementTeam, OrganizationPlayerPool, PlayerPoolMember, PoolSearchResult, PublicPlayerPool, TopPool } from '@/playerPool/types';

/**
 * The organization's own pool (staff only).
 *
 * @param organizationId - The organization
 * @returns The pool's id, open/closed state and link token, or null when the
 *   caller isn't staff (or the org has no pool)
 */
export async function fetchOrganizationPlayerPool(organizationId: string): Promise<OrganizationPlayerPool | null> {
  const { data, error } = await supabase.rpc('get_organization_player_pool', { p_organization_id: organizationId });
  if (error) throw new Error(`Failed to load the Player Pool: ${error.message}`);
  const r = data as { found: boolean; pool_id?: string; is_open?: boolean; join_token?: string };
  if (!r.found) return null;
  return { poolId: r.pool_id!, isOpen: r.is_open!, joinToken: r.join_token! };
}

/**
 * Everyone in a pool: people who asked or were invited, plus everyone who ever
 * played for the organization (staff only).
 *
 * @param poolId - The pool
 * @returns The members, or null when the caller isn't staff
 */
export async function fetchPlayerPoolMembers(poolId: string): Promise<PlayerPoolMember[] | null> {
  const { data, error } = await supabase.rpc('get_player_pool', { p_pool_id: poolId });
  if (error) throw new Error(`Failed to load the Player Pool: ${error.message}`);
  const r = data as unknown as { found: boolean; members?: PlayerPoolMember[] };
  return r.found ? (r.members ?? []) : null;
}

/**
 * Search open pools by anything: organization, LO, venue, city or zip.
 *
 * @param query - What the player typed (fewer than 2 characters returns nothing)
 * @returns Up to 25 matches, each with what matched
 */
export async function searchPlayerPools(query: string): Promise<PoolSearchResult[]> {
  const { data, error } = await supabase.rpc('search_player_pools', { p_query: query });
  if (error) throw new Error(`Search failed: ${error.message}`);
  return (data ?? []).map((r) => ({
    poolId: r.pool_id, ownerName: r.owner_name, city: r.city, state: r.state, matchedOn: r.matched_on,
  }));
}

/**
 * Up to 10 open organizations, most active leagues first, for Find a League
 * before anything is typed. Closed pools are left out, like search.
 *
 * @returns Organizations with their active league count
 */
export async function fetchTopPlayerPools(): Promise<TopPool[]> {
  const { data, error } = await supabase.rpc('top_player_pools');
  if (error) throw new Error(`Failed to load organizations: ${error.message}`);
  return (data ?? []).map((r) => ({
    poolId: r.pool_id, ownerName: r.owner_name, city: r.city, state: r.state, leagueCount: r.league_count,
  }));
}

/**
 * The public organization page: by pool id (open pools) or link token (any pool).
 *
 * @param key - `{ poolId }` from search, or `{ token }` from the owner's link
 * @returns The page data, or null when it doesn't exist (or is closed and no token)
 */
export async function fetchPublicPlayerPool(key: { poolId?: string; token?: string }): Promise<PublicPlayerPool | null> {
  const { data, error } = await supabase.rpc('get_player_pool_public', {
    p_pool_id: key.poolId, p_token: key.token,
  });
  if (error) throw new Error(`Failed to load the organization: ${error.message}`);
  const r = data as unknown as PublicPlayerPool & { found: boolean };
  return r.found ? r : null;
}

/**
 * The teams a Player Pool member can be put on (onboarding 2.6): this
 * organization's teams in an upcoming or active season, not byes, with how
 * full each is. Staff only (anyone else gets an empty list).
 *
 * @param organizationId - The organization whose pool screen this is
 * @returns Teams sorted by league, then name
 */
export async function fetchOrgTeamsForPlacement(organizationId: string): Promise<PlacementTeam[]> {
  const { data, error } = await supabase.rpc('get_org_teams_for_placement', { p_organization_id: organizationId });
  if (error) throw new Error(`Failed to load teams: ${error.message}`);
  return (data as unknown as PlacementTeam[]) ?? [];
}

/**
 * The organizations the signed-in player belongs to, each with its Player
 * Pool join token, for Invite a Friend. The `get_my_invite_pools` RPC decides
 * "belongs" (staff, in the pool and not opted out, or on a team in its
 * leagues) and only ever returns the caller's own organizations.
 *
 * @returns One entry per organization, sorted by name; empty when signed out
 */
export async function fetchMyInvitePools(): Promise<InvitePool[]> {
  const { data, error } = await supabase.rpc('get_my_invite_pools');
  if (error) throw new Error(`Failed to load your organizations: ${error.message}`);
  return (data ?? []).map((r) => ({
    poolId: r.pool_id,
    organizationId: r.organization_id,
    organizationName: r.organization_name,
    joinToken: r.join_token,
  }));
}

/**
 * The organization pools a player is in, for My Teams' organization headings.
 * "In" means the same as the pool page's `me.in_pool`: they joined (link or
 * search) and haven't removed themselves. A 'previous' row (someone who only
 * played there once) is not "in". A plain select, not an RPC: a player only
 * ever reads their own rows here, and no contact details are involved.
 *
 * @param memberId - The signed-in player's members.id
 * @returns One entry per organization pool, sorted by organization name
 */
export async function fetchMyPlayerPools(memberId: string): Promise<MyPlayerPool[]> {
  const { data, error } = await supabase
    .from('player_pool_members')
    .select('pool_id, player_pools!inner(pool_type, organization:organizations!owner_organization_id(id, organization_name))')
    .eq('member_id', memberId)
    .eq('opted_out', false)
    .neq('source', 'previous')
    .eq('player_pools.pool_type', 'organization');
  if (error) throw new Error(`Failed to load your Player Pools: ${error.message}`);
  return (data ?? [])
    .flatMap((r) => {
      const org = r.player_pools?.organization;
      return org ? [{ poolId: r.pool_id, organizationId: org.id, organizationName: org.organization_name }] : [];
    })
    .sort((a, b) => a.organizationName.localeCompare(b.organizationName));
}

/** Someone who left an organization's Player Pool (so can't be put on its teams). */
export interface PlayerWhoLeftPool {
  member_id: string;
  name: string;
  organization_name: string;
}

/**
 * Of these players, the ones who left the league's organization Player Pool
 * (Ed 2026-12-28: you must be in the pool to play there). Edit Team asks this
 * before saving: its save clears the roster and re-adds everyone, so a player
 * the database refuses halfway through would leave the team empty.
 *
 * @param leagueId - The team's league (its organization's pool is checked)
 * @param memberIds - Everyone about to be on the roster
 * @returns The ones who left, or [] if none did
 */
export async function fetchPlayersWhoLeftPool(leagueId: string, memberIds: string[]): Promise<PlayerWhoLeftPool[]> {
  if (memberIds.length === 0) return [];
  const { data, error } = await supabase.rpc('players_who_left_pool', { p_league_id: leagueId, p_member_ids: memberIds });
  if (error) throw new Error(`Couldn't check the roster: ${error.message}`);
  return (data ?? []) as unknown as PlayerWhoLeftPool[];
}

/**
 * The sentence Edit Team shows for players who left the pool.
 *
 * @example leftPoolMessage([{ name: 'Sam Lee', organization_name: 'Valley League' }])
 * // "Sam Lee left the Valley League Player Pool. They need to rejoin it before they can be added to a team."
 */
export function leftPoolMessage(left: Pick<PlayerWhoLeftPool, 'name' | 'organization_name'>[]): string {
  const names = left.map((p) => p.name);
  const who = names.length <= 2 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  return `${who} left the ${left[0].organization_name} Player Pool. ${names.length === 1 ? 'They need' : 'They each need'} to rejoin it before they can be added to a team.`;
}
