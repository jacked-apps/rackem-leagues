/**
 * @fileoverview Every team name used in a season, for the team editor's name
 * checks (Ed 2026-12-14): the suggested "Team N" must skip names a withdrawn
 * team still carries (it shows in old match history), and a name already in
 * use is refused. The BYE row is left out ("BYE" has its own rule in
 * teamNameRules).
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/supabaseClient';
import { queryKeys } from '@/api/queryKeys';

export interface SeasonTeamName {
  id: string;
  name: string;
}

/**
 * All non-BYE teams in the season, any status (active, withdrawn, forfeited).
 *
 * @param seasonId - Season to look in
 */
export async function fetchSeasonTeamNames(seasonId: string): Promise<SeasonTeamName[]> {
  const { data, error } = await supabase
    .from('teams')
    .select('id, team_name, status')
    .eq('season_id', seasonId)
    .neq('status', 'bye');
  if (error) throw new Error(`Failed to load team names: ${error.message}`);
  return (data ?? []).map((t) => ({ id: t.id, name: t.team_name }));
}

/** The season's team names, refetched whenever the editor opens (staleTime 0). */
export function useSeasonTeamNames(seasonId: string | null | undefined) {
  return useQuery({
    queryKey: queryKeys.teams.namesBySeason(seasonId ?? ''),
    queryFn: () => fetchSeasonTeamNames(seasonId!),
    enabled: !!seasonId,
    staleTime: 0,
  });
}
