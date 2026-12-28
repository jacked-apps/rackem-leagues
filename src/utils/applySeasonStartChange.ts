/**
 * @fileoverview Change a season's start date (persistence)
 *
 * Operators: Change Start Date on a season's Schedule page. This file:
 *
 *   1. loads the season's weeks,
 *   2. works out the new date of every week (`computeStartDateChange`, pure),
 *   3. hands that plan to the database function `change_season_start_date`
 *      (migration 20261228192021), which does EVERY write in one transaction:
 *      all of it happens, or none of it does.
 *
 * The database function also locks the season (two moves can't collide),
 * re-checks for played games, and refuses if the schedule changed after the
 * plan was made. Its refusals carry a tag (START_GAMES_PLAYED, ...) that is
 * turned into a plain sentence here. An unexpected failure carries the step it
 * was on and Postgres's own reason; that goes to the log and to the error's
 * Copy text (error code SCH-02), and the operator sees a plain message.
 *
 * Matchups are never re-paired: week rows keep their ids, so every matchup
 * stays with its week.
 */
import { supabase } from '@/supabaseClient';
import { logger } from '@/utils/logger';
import { formatLocalDate } from '@/utils/formatters';
import { computeStartDateChange, type StartChangeWeek } from '@/utils/seasonStartChange';
import type { ErrorCode } from '@/lib/errorCodes';

export interface StartChangeResult {
  success: boolean;
  newStartDate?: string;
  newEndDate?: string;
  /** Plain reason for a failure, ready to show. */
  error?: string;
  /** Set for real failures (not for expected refusals like "games were played"). */
  errorCode?: ErrorCode;
  /** Technical detail for the error's Copy text and the log. */
  detail?: string;
}

/**
 * Whether any match in the season has really been played. Once play has begun the
 * start date can no longer move (the operator uses "Insert Week Off" instead).
 * Used to grey out the button; the database function re-checks the same rule.
 *
 * "Played" = started, finished, waiting on verification, or forfeited by hand.
 * NOT played: a match the daily auto-forfeit sweep settled (`sweep_auto_forfeits`:
 * status 'completed' with no start or finish time). The sweep runs the morning
 * after a night whether or not the league met, so a bye or a team with no captain
 * yet would otherwise lock a season whose first night was called off.
 *
 * @param seasonId - The season to check.
 * @returns true if any match shows real play.
 */
export async function seasonHasPlay(seasonId: string): Promise<boolean> {
  const { count, error } = await supabase
    .from('matches')
    .select('id', { count: 'exact', head: true })
    .eq('season_id', seasonId)
    .or('started_at.not.is.null,completed_at.not.is.null,status.in.(in_progress,awaiting_verification,forfeited)');
  if (error) throw new Error(error.message);
  return (count ?? 0) > 0;
}

/**
 * What the operator reads when something really breaks: an apology, the code to
 * quote, and what to do. The code is also on the error's Copy button.
 */
const problemMessage = (code: ErrorCode) =>
  `Sorry, we ran into a problem changing the start date (code ${code}). Nothing was changed. Please try again, or contact us to report the problem.`;

/** The database function's expected refusals, as plain sentences. */
const REFUSALS: Record<string, string> = {
  START_GAMES_PLAYED:
    'Games have already been played, so the start date can no longer move. Use Insert Week Off instead.',
  START_SCHEDULE_CHANGED:
    'The schedule changed after you opened this window (someone may have just moved it). Nothing was changed. Close the window and try again.',
  START_SEASON_NOT_FOUND: 'This season could not be found. Nothing was changed. Reload the page.',
  START_WEEK_NOT_IN_SEASON:
    'The schedule changed while you were working. Nothing was changed. Reload the page and try again.',
};

/**
 * Move a season to a new first night and re-date its weeks, all or nothing.
 *
 * @param seasonId - The season to move.
 * @param newStart - The new first night, YYYY-MM-DD (same night of the week).
 * @returns Success with the new start/end, or a plain failure reason (plus an
 *   error code and detail for real failures). Never throws.
 */
export async function applySeasonStartChange(
  seasonId: string,
  newStart: string,
): Promise<StartChangeResult> {
  const { data: rows, error: weeksErr } = await supabase
    .from('season_weeks')
    .select('id, scheduled_date, week_name, week_type, notes')
    .eq('season_id', seasonId);
  if (weeksErr) {
    logger.error('Start date change: loading the schedule failed', { seasonId, error: weeksErr.message });
    return {
      success: false,
      error: problemMessage('SCH-01'),
      errorCode: 'SCH-01',
      detail: `loading season_weeks: ${weeksErr.message}`,
    };
  }

  const weeks: StartChangeWeek[] = (rows ?? []).map((r) => ({
    id: r.id,
    date: r.scheduled_date,
    weekType: r.week_type,
    label: r.notes ?? r.week_name,
  }));

  // Wrong night, a past date, the same date: plain refusals from the pure step.
  let plan;
  try {
    plan = computeStartDateChange(weeks, newStart, formatLocalDate(new Date()));
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : String(err) };
  }
  // The first night the plan was made from; the database refuses if it moved since.
  const expectedStart = weeks.map((w) => w.date).sort()[0];

  const { error } = await supabase.rpc('change_season_start_date', {
    p_season_id: seasonId,
    p_expected_start: expectedStart,
    p_new_start: plan.newStartDate,
    p_new_end: plan.newEndDate,
    p_delete_week_ids: plan.deleteWeekIds,
    p_date_updates: plan.dateUpdates,
  });

  if (error) {
    const tag = /^(START_[A-Z_]+):/.exec(error.message)?.[1];
    if (tag && REFUSALS[tag]) {
      logger.warn('Start date change refused', { seasonId, newStart, reason: error.message });
      return { success: false, error: REFUSALS[tag] };
    }
    // Unexpected: the database names the step and its own reason in `details`.
    const detail = [error.message, error.details].filter(Boolean).join(' | ');
    logger.error('Start date change failed; nothing was changed', { seasonId, newStart, detail });
    return {
      success: false,
      error: problemMessage('SCH-02'),
      errorCode: 'SCH-02',
      detail,
    };
  }

  return { success: true, newStartDate: plan.newStartDate, newEndDate: plan.newEndDate };
}
