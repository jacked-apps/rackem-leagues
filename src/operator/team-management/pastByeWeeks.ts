/**
 * @fileoverview The BYE's past, settled weeks: the list the league operator
 * picks makeups from when filling a BYE mid-season (Ed 2026-12-14).
 *
 * A bye week is a match against the BYE. The nightly sweep settles a past one
 * as a win for the other team (they had the night off). When a new team fills
 * the BYE, each of those weeks either stands (the new team carries the loss)
 * or is reopened as a makeup, the operator's call, per week.
 */

import { supabase } from '@/supabaseClient';

/** Statuses that mean a match is settled (the sweep marks bye weeks completed). */
const SETTLED_STATUSES = ['in_progress', 'awaiting_verification', 'completed', 'forfeited'];

export interface PastByeWeek {
  matchId: string;
  /** ISO date of the week, e.g. "2026-11-22". */
  date: string;
  /** The team that played (or sat out against) the BYE. */
  opponentName: string;
  /** True when the opponent was given the win. */
  opponentWon: boolean;
}

/**
 * The BYE's settled weeks, oldest first. Upcoming weeks aren't listed: they
 * simply become the new team's matches.
 *
 * @param byeTeamId - The BYE team's id
 */
export async function fetchPastByeWeeks(byeTeamId: string): Promise<PastByeWeek[]> {
  const { data, error } = await supabase
    .from('matches')
    .select('id, status, winner_team_id, home_team_id, away_team_id, week:season_weeks!inner(scheduled_date), home:teams!matches_home_team_id_fkey(team_name), away:teams!matches_away_team_id_fkey(team_name)')
    .or(`home_team_id.eq.${byeTeamId},away_team_id.eq.${byeTeamId}`);
  if (error) throw new Error(`Failed to load the BYE's past weeks: ${error.message}`);

  return (data ?? [])
    .filter((m) => m.winner_team_id !== null || SETTLED_STATUSES.includes(m.status))
    .map((m) => {
      const opponentIsHome = m.away_team_id === byeTeamId;
      const opponentId = opponentIsHome ? m.home_team_id : m.away_team_id;
      return {
        matchId: m.id,
        date: m.week.scheduled_date,
        opponentName: (opponentIsHome ? m.home?.team_name : m.away?.team_name) ?? 'Unknown team',
        opponentWon: m.winner_team_id !== null && m.winner_team_id === opponentId,
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}
