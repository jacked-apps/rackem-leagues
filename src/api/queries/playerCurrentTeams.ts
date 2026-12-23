/**
 * @fileoverview The teams a player is on this season (onboarding 2.7, Ed
 * 2026-12-22): shown when anyone taps a player's name, so an operator can
 * find where someone plays instead of adding them again (the Robert Lipham
 * duplicate). "This season" = a season that hasn't finished, on a team still
 * playing; the RPC `get_player_current_teams` decides that.
 */
import { supabase } from '@/supabaseClient';

/** One of a player's current teams. */
export interface PlayerCurrentTeam {
  teamId: string;
  teamName: string;
  leagueName: string;
}

/**
 * A player's current teams, sorted by league then team.
 *
 * @param memberId - The player's members.id
 * @returns Their teams (empty when on none)
 */
export async function fetchPlayerCurrentTeams(memberId: string): Promise<PlayerCurrentTeam[]> {
  const { data, error } = await supabase.rpc('get_player_current_teams', { p_member_id: memberId });
  if (error) throw new Error(`Failed to load teams: ${error.message}`);
  return (data ?? []).map((r) => ({ teamId: r.team_id, teamName: r.team_name, leagueName: r.league_name }));
}
