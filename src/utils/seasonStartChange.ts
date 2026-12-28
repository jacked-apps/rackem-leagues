/**
 * @fileoverview Change a season's start date (pure logic)
 *
 * Works out how a season's weeks are re-dated when an operator moves the season to
 * a new first night. I/O-free; `applySeasonStartChange.ts` writes the result.
 *
 * THE MODEL (same as the week-off re-flow in `scheduleReflow.ts`):
 *  - A match never stores a date; it is bound to its week row. Week rows keep their
 *    ids and only their dates change, so every matchup stays with its week.
 *  - MOVING rows follow the season: every play week (regular + playoffs) and the
 *    "Season End Break" (it belongs before the playoffs, wherever they land).
 *  - FIXED rows stay on their calendar night: every other week off (a holiday, a
 *    championship). The moving rows flow around them.
 *  - A fixed week off that ends up outside the new season (before the new first night
 *    or after the new last night) no longer belongs to it and is deleted.
 *
 * The new start must land on the season's weekly grid (the same night of the week),
 * so the league's play night never changes here. The new first night must be today
 * or later. The current first night may already have passed (a delayed league);
 * whether any game was played is checked by the writer.
 */
import { parseLocalDate, formatLocalDate } from '@/utils/formatters';

/** The label that marks a week off as the break before playoffs. */
export const SEASON_END_BREAK_LABEL = 'Season End Break';

/**
 * The reminder shown when the picked first night is a blacked-out week off.
 * The operator can turn that week off back into a play night, then move.
 */
export const blackoutStartMessage = (label: string): string =>
  `${label} is blacked out on this date. Remove that week off to start the league on this date.`;

/** Minimal projection of a `season_weeks` row this logic needs. */
export interface StartChangeWeek {
  id: string;
  /** `scheduled_date`, YYYY-MM-DD. */
  date: string;
  /** `week_type`: 'regular' | 'playoffs' | 'blackout'. */
  weekType: string;
  /** A week off's label (`notes`, falling back to `week_name`). */
  label: string;
}

/** The re-dating plan for a start-date change. */
export interface StartChangePlan {
  /** Fixed weeks off that fall outside the moved season. */
  deleteWeekIds: string[];
  /** Every moving row whose date changes (apply order is up to the writer). */
  dateUpdates: Array<{ id: string; date: string }>;
  /** New `seasons.start_date`. */
  newStartDate: string;
  /** New `seasons.end_date` (the last moving row's night). */
  newEndDate: string;
}

const addWeeks = (isoDate: string, weeks: number): string => {
  const d = parseLocalDate(isoDate);
  d.setDate(d.getDate() + weeks * 7);
  return formatLocalDate(d);
};

/** Whole days from `a` to `b` (both YYYY-MM-DD), DST-safe. */
const daysBetween = (a: string, b: string): number =>
  Math.round((parseLocalDate(b).getTime() - parseLocalDate(a).getTime()) / 86_400_000);

/** True when a row moves with the season (play week or season-end break). */
export const movesWithSeason = (w: StartChangeWeek): boolean =>
  w.weekType === 'regular' ||
  w.weekType === 'playoffs' ||
  w.label === SEASON_END_BREAK_LABEL;

/**
 * Plan the re-dating for moving a season to a new first night.
 *
 * @param weeks - All `season_weeks` rows of the season (any order).
 * @param newStart - The new first night, YYYY-MM-DD.
 * @param today - Today, YYYY-MM-DD (passed in so the logic stays pure).
 * @returns The plan to persist.
 * @throws If the schedule is empty, the new start is a blacked-out week off, is in the past or is the current start, or it is not on the same night of the week.
 *
 * @example
 * // Wednesdays 7/01, 7/08, 7/15 + holiday 7/22 fixed; move start to 7/08:
 * // → weeks land on 7/08, 7/15, 7/29 (flowing around the 7/22 holiday).
 */
export function computeStartDateChange(
  weeks: StartChangeWeek[],
  newStart: string,
  today: string,
): StartChangePlan {
  if (weeks.length === 0) throw new Error('This season has no schedule to move.');

  const sorted = [...weeks].sort((a, b) => a.date.localeCompare(b.date));
  const currentStart = sorted[0].date;
  // A first night that has PASSED does not lock the season: an unplayed first night
  // is exactly when it needs moving (league delayed on the night). Only real play
  // locks it, and that check lives with the writer (`seasonHasPlay`).
  if (newStart < today) throw new Error('Pick today or a later date.');
  if (newStart === currentStart) throw new Error('That is already the start date.');
  if (daysBetween(currentStart, newStart) % 7 !== 0) {
    throw new Error('The new start must be on the same night of the week as the season.');
  }

  const moving = sorted.filter(movesWithSeason);
  const fixed = sorted.filter((w) => !movesWithSeason(w));
  // A season can't start on its own night off (week 1 would silently slip a week).
  const blockedStart = fixed.find((w) => w.date === newStart);
  if (blockedStart) throw new Error(blackoutStartMessage(blockedStart.label));
  const fixedDates = new Set(fixed.map((w) => w.date));

  // Walk the weekly grid from the new first night, giving each moving row (in its
  // current order) the next night that isn't a fixed week off.
  const dateUpdates: StartChangePlan['dateUpdates'] = [];
  let cursor = newStart;
  let lastMoving = newStart;
  for (const row of moving) {
    while (fixedDates.has(cursor)) cursor = addWeeks(cursor, 1);
    if (row.date !== cursor) dateUpdates.push({ id: row.id, date: cursor });
    lastMoving = cursor;
    cursor = addWeeks(cursor, 1);
  }

  // A fixed week off outside the moved season no longer belongs to it.
  const deleteWeekIds = fixed
    .filter((w) => w.date < newStart || w.date > lastMoving)
    .map((w) => w.id);

  return { deleteWeekIds, dateUpdates, newStartDate: newStart, newEndDate: lastMoving };
}
