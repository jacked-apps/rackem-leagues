/**
 * @fileoverview React Query wrapper for the Player Picker's search
 * (`searchPlayers`). Cached under playerPool, so pool changes refresh it.
 */
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { searchPlayers, type PlayerSearchParams } from '../queries/playerSearch';
import { queryKeys } from '../queryKeys';

/**
 * Search players as the user types.
 * @param params What to search and where.
 * @param enabled False to skip (e.g. pool scope with no organization yet).
 * @returns The query; `data` is the matching players.
 */
export function usePlayerSearch(params: PlayerSearchParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.playerPool.picker(params.scope, params.organizationId, params.query.trim()),
    queryFn: () => searchPlayers(params),
    enabled,
    staleTime: 30 * 1000, // rosters change often while a captain is building one
    placeholderData: keepPreviousData, // keep the list steady while typing
  });
}
