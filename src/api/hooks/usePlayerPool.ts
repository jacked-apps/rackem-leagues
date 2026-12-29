/**
 * @fileoverview TanStack Query hooks for the Player Pool. Every write
 * invalidates all Player Pool queries (`queryKeys.playerPool.all`), so the
 * staff list, the public page and search never show stale data after a change
 * (see the stale-cache note in src/api/client.ts: 5-minute staleTime).
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useUser } from '@/context/useUser';
import { queryKeys } from '../queryKeys';
import {
  fetchOrgTeamsForPlacement,
  fetchMyInvitePools,
  fetchMyPlayerPools,
  fetchOrganizationPlayerPool,
  fetchPlayerPoolMembers,
  fetchPublicPlayerPool,
  fetchTopPlayerPools,
  searchPlayerPools,
} from '../queries/playerPool';
import {
  addPoolMemberToTeam,
  joinPlayerPool,
  sendPlayerPoolHello,
  leavePlayerPool,
  setPlayerPoolOpen,
  setPoolMember,
} from '../mutations/playerPool';

/** The organization's own pool (staff only). Null when not staff. */
export function useOrganizationPlayerPool(organizationId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.playerPool.forOrganization(organizationId ?? ''),
    queryFn: () => fetchOrganizationPlayerPool(organizationId!),
    enabled: !!organizationId,
  });
}

/** Everyone in a pool (staff only). Null when not staff. */
export function usePlayerPoolMembers(poolId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.playerPool.members(poolId ?? ''),
    queryFn: () => fetchPlayerPoolMembers(poolId!),
    enabled: !!poolId,
  });
}

/** Search open pools. Runs once the query has 2+ characters. */
export function usePlayerPoolSearch(query: string) {
  const q = query.trim();
  return useQuery({
    queryKey: queryKeys.playerPool.search(q),
    queryFn: () => searchPlayerPools(q),
    enabled: q.length >= 2,
  });
}

/** The busiest open organizations, for Find a League's starting list. */
export function useTopPlayerPools() {
  return useQuery({ queryKey: queryKeys.playerPool.top(), queryFn: fetchTopPlayerPools });
}

/**
 * The public organization page, by pool id or link token. The answer carries
 * the signed-in person's own `me`, so the cache is kept per person: after a
 * sign-out and someone else signing in on the same device, they never see the
 * last person's "You're in" (or a stale signed-out "Add me").
 */
export function usePublicPlayerPool(key: { poolId?: string; token?: string }) {
  const { user } = useUser();
  return useQuery({
    queryKey: queryKeys.playerPool.publicView(key.token ?? key.poolId ?? '', user?.id ?? 'signed-out'),
    queryFn: () => fetchPublicPlayerPool(key),
    enabled: !!(key.poolId || key.token),
  });
}

/**
 * The organization pools a player is in, for My Teams' organization headings.
 * Keyed by member, so it can't leak between people on one device; joining or
 * leaving a pool refreshes it (every pool write invalidates playerPool.all).
 *
 * @param memberId - The signed-in player's members.id
 */
export function useMyPlayerPools(memberId: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.playerPool.mine(memberId ?? ''),
    queryFn: () => fetchMyPlayerPools(memberId!),
    enabled: !!memberId,
  });
}

/**
 * Invite a Friend: the organizations the signed-in player belongs to, each
 * with its Player Pool link. Keyed by member so it can't leak between people
 * on one device.
 *
 * @param memberId - The signed-in player's members.id (null = not loaded yet)
 */
export function useMyInvitePools(memberId: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.playerPool.invites(memberId ?? ''),
    queryFn: fetchMyInvitePools,
    enabled: !!memberId,
  });
}

/**
 * Teams a pool member can be put on (onboarding 2.6). Loads only when asked
 * (the Put on a team window is open).
 *
 * @param organizationId - The organization
 * @param enabled - Load now
 */
export function useOrgTeamsForPlacement(organizationId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.playerPool.placementTeams(organizationId ?? ''),
    queryFn: () => fetchOrgTeamsForPlacement(organizationId!),
    enabled: !!organizationId && enabled,
  });
}

/** Wrap a Player Pool write so success refreshes every Player Pool query. */
function usePoolWrite<TInput, TResult extends { ok: boolean; reason: string }>(write: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: write,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.playerPool.all }),
  });
}

/** Open or close a pool. */
export const useSetPlayerPoolOpen = () =>
  usePoolWrite((v: { poolId: string; isOpen: boolean }) => setPlayerPoolOpen(v.poolId, v.isOpen));

/** Join a pool or change your answers. */
export const useJoinPlayerPool = () => usePoolWrite(joinPlayerPool);

/** Send the "I joined" message to the league operators. */
export const useSendPlayerPoolHello = () => usePoolWrite(sendPlayerPoolHello);

/** Leave a pool ("don't contact me"). */
/**
 * Leave an organization's pool. That also takes the player off its current
 * teams (Ed 2026-12-28), so team queries refresh too (My Teams).
 */
export function useLeavePlayerPool() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: leavePlayerPool,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.playerPool.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.teams.all });
    },
  });
}

/** Hide / un-hide or set the owner note. */
export const useSetPoolMember = () => usePoolWrite(setPoolMember);

/**
 * Put a pool member on a team. Refreshes the pool list (its rows show current
 * teams) and every team query, so the roster is right wherever it shows.
 */
export function useAddPoolMemberToTeam() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: addPoolMemberToTeam,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.playerPool.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.teams.all });
    },
  });
}
