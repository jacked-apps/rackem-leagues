/**
 * @fileoverview A team joins an even league after play has started (scenario
 * F, Ed 2026-12-13): load the season's matches, plan with planLateJoin, and
 * apply it with the apply_late_join database function (one transaction).
 *
 * Called from useTeamActions after Add Team saves, only when the season has
 * started and has no BYE (with a BYE, Add Team steers to filling it).
 */

import { supabase } from '@/supabaseClient';
import { fetchPlanMatches } from './dropTeamOddLeague';
import { planLateJoin } from './planLateJoin';

export interface LateJoinResult {
  /** Weeks already played: recorded as no winner, no points for the new team. */
  missedWeeks: number;
  /** Remaining weeks the new team was paired into. */
  scheduledWeeks: number;
}

/**
 * @param teamId - The team just added
 * @param seasonId - Its season
 */
export async function applyLateJoin(teamId: string, seasonId: string): Promise<LateJoinResult> {
  const matches = await fetchPlanMatches(seasonId);
  const plan = planLateJoin(matches, teamId);
  const { error } = await supabase.rpc('apply_late_join', {
    p_team_id: teamId,
    p_season_id: seasonId,
    p_past_week_ids: plan.pastWeekIds,
    p_updates: plan.updates.map(({ matchId, homeTeamId, awayTeamId }) => ({ matchId, homeTeamId, awayTeamId })),
    p_byes: plan.byes,
  });
  if (error) throw new Error(error.message);
  return { missedWeeks: plan.pastWeekIds.length, scheduledWeeks: plan.updates.length };
}
