/**
 * @fileoverview Change a season's start date (persistence)
 *
 * Writes a {@link StartChangePlan} (from `seasonStartChange.ts`) to the database:
 *
 *   1. refuse if any match of the season has been started or played (the pure step
 *      also refuses a season whose first night has passed, or a new date in the past)
 *   2. delete fixed weeks off that fall outside the moved season
 *   3. park every changing week on a far-future date, then set its new date
 *      (two passes, so UNIQUE(season_id, scheduled_date) never trips mid-way)
 *   4. update seasons.start_date / end_date
 *   5. if the league's "started" date was this season's start, move it too
 *
 * Matches are never touched: week rows keep their ids, so every matchup stays with
 * its week. Like the week-off re-flow, the writes are not one transaction; a failure
 * part-way leaves dates that the operator can fix by applying the change again.
 */
import { supabase } from '@/supabaseClient';
import { logger } from '@/utils/logger';
import { tempParkingDate } from '@/utils/scheduleReflowApply';
import { formatLocalDate } from '@/utils/formatters';
import { computeStartDateChange, type StartChangeWeek } from '@/utils/seasonStartChange';

export interface StartChangeResult {
  success: boolean;
  newStartDate?: string;
  newEndDate?: string;
  /** Plain reason for a failure, ready to show. */
  error?: string;
}

/**
 * Whether any match in the season has been started or played. Once play has begun
 * the start date can no longer move (the operator uses "Insert Week Off" instead).
 *
 * @param seasonId - The season to check.
 * @returns true if any match has a start/finish time or has left 'scheduled'.
 */
export async function seasonHasPlay(seasonId: string): Promise<boolean> {
  const { count, error } = await supabase
    .from('matches')
    .select('id', { count: 'exact', head: true })
    .eq('season_id', seasonId)
    .or('started_at.not.is.null,completed_at.not.is.null,status.neq.scheduled');
  if (error) throw new Error(error.message);
  return (count ?? 0) > 0;
}

/**
 * Move a season to a new first night and re-date its weeks.
 *
 * @param seasonId - The season to move.
 * @param newStart - The new first night, YYYY-MM-DD (same night of the week).
 * @returns Success with the new start/end, or a plain failure reason. Never throws.
 */
export async function applySeasonStartChange(
  seasonId: string,
  newStart: string,
): Promise<StartChangeResult> {
  const fail = (message: string, detail?: string): StartChangeResult => {
    if (detail) logger.error('Start date change failed', { seasonId, error: detail });
    return { success: false, error: message };
  };

  try {
    if (await seasonHasPlay(seasonId)) {
      return fail('Games have already been played, so the start date can no longer move. Use Insert Week Off instead.');
    }
  } catch (err) {
    return fail('Could not check the season. Please try again.', String(err));
  }

  const { data: season, error: seasonErr } = await supabase
    .from('seasons')
    .select('league_id, start_date')
    .eq('id', seasonId)
    .single();
  if (seasonErr || !season) return fail('Could not load the season. Please try again.', seasonErr?.message);

  const { data: rows, error: weeksErr } = await supabase
    .from('season_weeks')
    .select('id, scheduled_date, week_name, week_type, notes')
    .eq('season_id', seasonId);
  if (weeksErr) return fail('Could not load the schedule. Please try again.', weeksErr.message);

  const weeks: StartChangeWeek[] = (rows ?? []).map((r) => ({
    id: r.id,
    date: r.scheduled_date,
    weekType: r.week_type,
    label: r.notes ?? r.week_name,
  }));

  let plan;
  try {
    plan = computeStartDateChange(weeks, newStart, formatLocalDate(new Date()));
  } catch (err) {
    return fail(err instanceof Error ? err.message : String(err));
  }

  if (plan.deleteWeekIds.length > 0) {
    const { error } = await supabase.from('season_weeks').delete().in('id', plan.deleteWeekIds);
    if (error) return fail('Could not move the schedule. Please try again.', error.message);
  }

  // Pass 1 parks, pass 2 lands: no two rows ever share a night in between.
  for (let i = 0; i < plan.dateUpdates.length; i++) {
    const { error } = await supabase
      .from('season_weeks')
      .update({ scheduled_date: tempParkingDate(i) })
      .eq('id', plan.dateUpdates[i].id);
    if (error) return fail('Could not move the schedule. Please try again.', error.message);
  }
  for (const u of plan.dateUpdates) {
    const { error } = await supabase.from('season_weeks').update({ scheduled_date: u.date }).eq('id', u.id);
    if (error) return fail('The schedule only partly moved. Apply the change again to finish it.', error.message);
  }

  const { error: datesErr } = await supabase
    .from('seasons')
    .update({ start_date: plan.newStartDate, end_date: plan.newEndDate })
    .eq('id', seasonId);
  if (datesErr) return fail('The weeks moved, but the season dates did not update. Apply the change again.', datesErr.message);

  // The league's "Started" date follows its first season's start.
  const { error: leagueErr } = await supabase
    .from('leagues')
    .update({ league_start_date: plan.newStartDate })
    .eq('id', season.league_id)
    .eq('league_start_date', season.start_date);
  if (leagueErr) logger.error('Start date change: league start not updated', { seasonId, error: leagueErr.message });

  return { success: true, newStartDate: plan.newStartDate, newEndDate: plan.newEndDate };
}
