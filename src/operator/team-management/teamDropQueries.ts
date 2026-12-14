/**
 * @fileoverview The database calls behind Manage Teams' trash-can action
 * (useTeamDrop), kept out of the hook so a real-database test can cover them
 * (CLAUDE.md: a query change needs a real-database test).
 */

import { supabase } from '@/supabaseClient';

/** Statuses that mean a match has begun or finished. */
const PLAYED_STATUSES = '(in_progress,awaiting_verification,completed,forfeited)';

/**
 * How many matches the team is on (any status).
 *
 * @param teamId - Team to count for
 */
export async function countTeamMatches(teamId: string): Promise<number> {
  const { count, error } = await supabase
    .from('matches')
    .select('id', { count: 'exact', head: true })
    .or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

/**
 * How many of the team's matches are played, under way or settled.
 *
 * @param teamId - Team to count for
 */
export async function countTeamPlayedMatches(teamId: string): Promise<number> {
  const { count, error } = await supabase
    .from('matches')
    .select('id', { count: 'exact', head: true })
    .or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`)
    .or(`winner_team_id.not.is.null,status.in.${PLAYED_STATUSES}`);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

/**
 * Delete a team that has no matches (a typo or pre-schedule cleanup).
 *
 * @param teamId - Team to delete
 */
export async function deleteTeamWithoutMatches(teamId: string): Promise<void> {
  const { error } = await supabase.from('teams').delete().eq('id', teamId);
  if (error) throw new Error(error.message);
}

/**
 * Even league, after play: the team is withdrawn and a new BYE takes its
 * remaining matches (drop_team_mid_season).
 *
 * @param teamId - Team to drop
 * @param seasonId - Its season
 */
export async function dropTeamMidSeason(teamId: string, seasonId: string): Promise<void> {
  const { error } = await supabase.rpc('drop_team_mid_season', { p_team_id: teamId, p_season_id: seasonId });
  if (error) throw new Error(error.message);
}
