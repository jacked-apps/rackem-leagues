/**
 * @fileoverview Display words for the Player Pool, in one place so the
 * player's page and the LO's screen say the same thing.
 */

import type { LookingFor, Weekday } from './types';

/** Weekdays in calendar order (Sunday first, like a wall calendar). */
export const WEEKDAYS: { value: Weekday; label: string }[] = [
  { value: 'sunday', label: 'Sunday' },
  { value: 'monday', label: 'Monday' },
  { value: 'tuesday', label: 'Tuesday' },
  { value: 'wednesday', label: 'Wednesday' },
  { value: 'thursday', label: 'Thursday' },
  { value: 'friday', label: 'Friday' },
  { value: 'saturday', label: 'Saturday' },
];

/** "sunday" → "Sunday". */
export function dayLabel(day: Weekday): string {
  return WEEKDAYS.find((d) => d.value === day)?.label ?? day;
}

/** Nights in calendar order, joined: "Sunday, Tuesday". */
export function nightsLabel(nights: Weekday[]): string {
  return WEEKDAYS.filter((d) => nights.includes(d.value)).map((d) => d.label).join(', ');
}

/** What a player is looking for, in words. */
export const LOOKING_FOR: { value: LookingFor; label: string }[] = [
  { value: 'need_team', label: 'I need a team' },
  { value: 'have_team', label: "I'm bringing a team" },
  { value: 'sub_only', label: 'Sub only' },
];

/** "need_team" → "I need a team". */
export function lookingForLabel(value: LookingFor | null): string {
  return LOOKING_FOR.find((l) => l.value === value)?.label ?? '';
}

/** League game types in words. */
export function gameLabel(gameType: string): string {
  return ({ eight_ball: '8-ball', nine_ball: '9-ball', ten_ball: '10-ball' } as Record<string, string>)[gameType] ?? gameType;
}

/** "1 league running", "3 leagues running", "No leagues running yet". */
export function leagueCountText(n: number): string {
  if (n === 0) return 'No leagues running yet';
  return `${n} ${n === 1 ? 'league' : 'leagues'} running`;
}
