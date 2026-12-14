/**
 * @fileoverview Season schedule state + the pre-season "start over" actions.
 *
 * Ed's rules (2026-12-13; docs/list/2026-11-21-gated-odd-league-drop.md): a
 * schedule has an even number of spots (real teams + a BYE when odd). When an
 * add or drop keeps the number of spots, the team swaps with the BYE and the
 * schedule stays (drop from an even league: dropTeamToByePreseason; fill the
 * BYE: finishByeFill). When it changes the number of spots and no game is
 * played yet, the schedule is thrown away and rebuilt from the chart. Once any
 * game is played, a drop re-pairs instead (dropTeamOddLeague /
 * drop_team_mid_season).
 */

import { supabase } from '@/supabaseClient';
import { clearSchedule } from '@/utils/scheduleGenerator';

/** Statuses that mean a match has begun or finished. */
const PLAYED_STATUSES = ['in_progress', 'awaiting_verification', 'completed', 'forfeited'];

export interface SeasonScheduleState {
  /** The season has at least one match. */
  hasSchedule: boolean;
  /** At least one match has begun, finished, or has a winner (incl. a settled bye). */
  started: boolean;
}

/**
 * @param seasonId - Season to inspect
 * @returns Whether it has a schedule and whether play has begun
 */
export async function fetchSeasonScheduleState(seasonId: string): Promise<SeasonScheduleState> {
  const [all, played] = await Promise.all([
    supabase.from('matches').select('id', { count: 'exact', head: true }).eq('season_id', seasonId),
    supabase
      .from('matches')
      .select('id', { count: 'exact', head: true })
      .eq('season_id', seasonId)
      .or(`winner_team_id.not.is.null,status.in.(${PLAYED_STATUSES.join(',')})`),
  ]);
  const error = all.error ?? played.error;
  if (error) throw new Error(`Failed to check the schedule: ${error.message}`);
  return { hasSchedule: (all.count ?? 0) > 0, started: (played.count ?? 0) > 0 };
}

/**
 * Pre-season removal: delete the whole schedule (and its BYE), then the team.
 * Nothing has been played, so no history is lost. The schedule goes first
 * because a team with matches can't be deleted (FK RESTRICT). If the team
 * delete then fails, the operator is left with an empty schedule to rebuild,
 * the same next step they were going to take anyway.
 *
 * @param teamId - Team to remove
 * @param seasonId - Its season
 */
export async function removeTeamAndClearSchedule(teamId: string, seasonId: string): Promise<void> {
  const cleared = await clearSchedule(seasonId);
  if (!cleared.success) throw new Error(cleared.error ?? 'Failed to clear the schedule');
  const { error } = await supabase.from('teams').delete().eq('id', teamId);
  if (error) throw new Error(`Schedule cleared, but the team could not be deleted: ${error.message}`);
}

/**
 * Scenario A: before any game, a team dropped from an even league (no BYE)
 * becomes the BYE in place. Its captain, players, name, venue and join links
 * go; its lineups are emptied; the schedule is unchanged. The database
 * function refuses a league with a BYE or one where games were played.
 *
 * @param teamId - Team to drop
 * @param seasonId - Its season
 */
export async function dropTeamToByePreseason(teamId: string, seasonId: string): Promise<void> {
  const { error } = await supabase.rpc('drop_team_to_bye_preseason', { p_team_id: teamId, p_season_id: seasonId });
  if (error) throw new Error(error.message);
}

/**
 * Scenarios D + H: after the BYE row is filled in place (name, captain,
 * players, venue; now active), the past bye weeks the operator ticked go back
 * to unplayed as makeups (the rest stand), its upcoming home matches get its
 * venue, and tables are re-dealt. The schedule is unchanged.
 *
 * @param teamId - The team that was the BYE
 * @param makeupMatchIds - Past bye weeks to reopen (from ByeMakeupChecklist)
 * @returns How many past bye weeks were reopened
 */
export async function finishByeFill(teamId: string, makeupMatchIds: string[]): Promise<number> {
  const { data, error } = await supabase.rpc('finish_bye_fill', { p_team_id: teamId, p_makeup_match_ids: makeupMatchIds });
  if (error) throw new Error(error.message);
  return data ?? 0;
}
