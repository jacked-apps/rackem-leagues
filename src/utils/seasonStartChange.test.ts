/**
 * @fileoverview Tests for computeStartDateChange — moving a season's first night.
 * Expected dates come from the rule: every play week and the season-end break move
 * in order to the next open night from the new start; holiday weeks off stay put;
 * a holiday outside the moved season is dropped.
 */
import { describe, it, expect } from 'vitest';
import { computeStartDateChange, type StartChangeWeek } from './seasonStartChange';

// Wednesdays: 3 regular, a July-15 holiday, season-end break, playoffs.
const weeks: StartChangeWeek[] = [
  { id: 'w1', date: '2026-07-01', weekType: 'regular', label: 'Week 1' },
  { id: 'w2', date: '2026-07-08', weekType: 'regular', label: 'Week 2' },
  { id: 'hol', date: '2026-07-15', weekType: 'blackout', label: 'Holiday' },
  { id: 'w3', date: '2026-07-22', weekType: 'regular', label: 'Week 3' },
  { id: 'brk', date: '2026-07-29', weekType: 'blackout', label: 'Season End Break' },
  { id: 'po', date: '2026-08-05', weekType: 'playoffs', label: 'Playoffs' },
];

// The seasons below haven't started yet.
const TODAY = '2026-06-01';

const datesAfter = (plan: ReturnType<typeof computeStartDateChange>) => {
  const moved = Object.fromEntries(plan.dateUpdates.map((u) => [u.id, u.date]));
  return weeks
    .filter((w) => !plan.deleteWeekIds.includes(w.id))
    .map((w) => [w.id, moved[w.id] ?? w.date]);
};

describe('computeStartDateChange', () => {
  it('later by a week: weeks flow around the fixed holiday, break stays before playoffs', () => {
    const plan = computeStartDateChange(weeks, '2026-07-08', TODAY);
    expect(datesAfter(plan)).toEqual([
      ['w1', '2026-07-08'],
      ['w2', '2026-07-22'], // 7/15 is the holiday
      ['hol', '2026-07-15'],
      ['w3', '2026-07-29'],
      ['brk', '2026-08-05'],
      ['po', '2026-08-12'],
    ]);
    expect(plan.newStartDate).toBe('2026-07-08');
    expect(plan.newEndDate).toBe('2026-08-12');
    expect(plan.deleteWeekIds).toEqual([]);
  });

  it('later past a holiday: the holiday now before the season is dropped', () => {
    const plan = computeStartDateChange(weeks, '2026-07-22', TODAY);
    expect(plan.deleteWeekIds).toEqual(['hol']);
    expect(datesAfter(plan)).toEqual([
      ['w1', '2026-07-22'],
      ['w2', '2026-07-29'],
      ['w3', '2026-08-05'],
      ['brk', '2026-08-12'],
      ['po', '2026-08-19'],
    ]);
  });

  it('earlier by two weeks: everything pulls in, holiday still skipped', () => {
    const plan = computeStartDateChange(weeks, '2026-06-17', TODAY);
    expect(datesAfter(plan)).toEqual([
      ['w1', '2026-06-17'],
      ['w2', '2026-06-24'],
      ['hol', '2026-07-15'],
      ['w3', '2026-07-01'],
      ['brk', '2026-07-08'],
      ['po', '2026-07-22'],
    ]);
    expect(plan.newEndDate).toBe('2026-07-22');
  });

  it('earlier so far a holiday lands after the season: it is dropped', () => {
    const short: StartChangeWeek[] = [
      { id: 'a', date: '2026-07-01', weekType: 'regular', label: 'Week 1' },
      { id: 'b', date: '2026-07-08', weekType: 'playoffs', label: 'Playoffs' },
      { id: 'hol', date: '2026-07-15', weekType: 'blackout', label: 'Holiday' },
      { id: 'c', date: '2026-07-22', weekType: 'regular', label: 'x' },
    ];
    const plan = computeStartDateChange(short, '2026-06-03', TODAY);
    expect(plan.deleteWeekIds).toEqual(['hol']);
    expect(plan.newEndDate).toBe('2026-06-17');
  });

  it('refuses to start on a blacked-out week off, naming it', () => {
    // 7/15 is the fixed Holiday week off in the sample schedule.
    expect(() => computeStartDateChange(weeks, '2026-07-15', TODAY)).toThrow(
      'Holiday is blacked out on this date. Remove that week off to start the league on this date.',
    );
  });

  it('refuses a different night of the week', () => {
    expect(() => computeStartDateChange(weeks, '2026-07-09', TODAY)).toThrow(/same night/);
  });

  it('a first night that passed unplayed can still move (league delayed on the night)', () => {
    // First night 7/01 was called off; operator fixes it the next day (7/02).
    const plan = computeStartDateChange(weeks, '2026-07-08', '2026-07-02');
    expect(plan.newStartDate).toBe('2026-07-08');
    expect(datesAfter(plan)[0]).toEqual(['w1', '2026-07-08']);
  });

  it('allows a season that starts today', () => {
    expect(computeStartDateChange(weeks, '2026-07-08', '2026-07-01').newStartDate).toBe('2026-07-08');
  });

  it('refuses a new date in the past', () => {
    expect(() => computeStartDateChange(weeks, '2026-06-24', '2026-06-25')).toThrow(/today or a later/);
  });

  it('refuses the current start', () => {
    expect(() => computeStartDateChange(weeks, '2026-07-01', TODAY)).toThrow(/already/);
  });
});
