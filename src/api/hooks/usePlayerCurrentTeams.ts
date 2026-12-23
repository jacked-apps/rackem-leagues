/**
 * @fileoverview Hook for a player's current teams (onboarding 2.7), loaded
 * only while their name popover is open.
 */
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../queryKeys';
import { fetchPlayerCurrentTeams } from '../queries/playerCurrentTeams';

/**
 * @param memberId - The player's members.id
 * @param enabled - Load now (the popover is open)
 */
export function usePlayerCurrentTeams(memberId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.teams.currentForPlayer(memberId ?? ''),
    queryFn: () => fetchPlayerCurrentTeams(memberId!),
    enabled: !!memberId && enabled,
  });
}
