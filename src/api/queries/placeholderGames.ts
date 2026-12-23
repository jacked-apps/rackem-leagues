/**
 * @fileoverview How many games a placeholder has played, per league, for the
 * claim screen (Ed 2026-12-23): "Dennis has played 23 games in Tuesday
 * 8-Ball" instead of "Has played games". Counted like stats count: completed,
 * confirmed by both teams, not a tiebreaker (RPC placeholder_games_by_league).
 */
import { supabase } from '@/supabaseClient';

/** Games in one league. */
export interface LeagueGames {
  leagueName: string;
  games: number;
}

/**
 * @param memberId - The placeholder's members.id
 * @returns Leagues with games, most games first (empty when none)
 */
export async function fetchPlaceholderGames(memberId: string): Promise<LeagueGames[]> {
  const { data, error } = await supabase.rpc('placeholder_games_by_league', { p_member_id: memberId });
  if (error) throw new Error(`Failed to load games: ${error.message}`);
  return (data ?? []).map((r) => ({ leagueName: r.league_name, games: r.games }));
}
