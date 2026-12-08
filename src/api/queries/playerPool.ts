/**
 * @fileoverview Read queries for the Player Pool. Each wraps one SECURITY
 * DEFINER RPC (supabase/migrations/20261202011544_player_pool_public_rpcs.sql
 * and 20261202011645_player_pool_staff_rpcs.sql); the RPCs decide what each
 * caller may see. Plan: docs/plans/2026-12-01-001-feat-player-pool-plan.md.
 */

import { supabase } from '@/supabaseClient';
import type { OrganizationPlayerPool, PlayerPoolMember, PoolSearchResult, PublicPlayerPool, TopPool } from '@/playerPool/types';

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
