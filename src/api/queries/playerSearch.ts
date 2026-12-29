/**
 * @fileoverview The Player Picker's search (Ed 2026-12-29): one server
 * function, `search_players` (supabase/migrations/20261229173006), so every
 * picker finds players the same way.
 *
 * Scopes:
 * - `pool`: the organization's Player Pool (team players incl. placeholders,
 *   staff, joiners), minus anyone who left it.
 * - `all`:  every registered player (placeholders are only found through
 *   their organization's pool).
 */
import { supabase } from '@/supabaseClient';
import type { PartialMember } from '@/types/member';

/** Where the picker looks. */
export type PlayerScope = 'pool' | 'all';

export interface PlayerSearchParams {
  /** Name or player number; empty = the first 50 alphabetically. */
  query: string;
  scope: PlayerScope;
  /** The organization whose pool to search (needed for `pool`). */
  organizationId: string | null;
}

/**
 * Search players. Returns at most 50, by last then first name.
 * @throws Error when the search fails (the picker shows its error state).
 */
export async function searchPlayers({ query, scope, organizationId }: PlayerSearchParams): Promise<PartialMember[]> {
  const { data, error } = await supabase.rpc('search_players', {
    p_query: query,
    p_scope: scope,
    ...(organizationId ? { p_organization_id: organizationId } : {}),
  });
  if (error) throw new Error(`Couldn't search players: ${error.message}`);
  return data ?? [];
}
