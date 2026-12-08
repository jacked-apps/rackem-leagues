/**
 * @fileoverview Display words for the Player Pool, in one place so the
 * player's page and the LO's screen say the same thing.
 */

import type { GameType, LookingFor, Weekday } from './types';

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

/** Nights in calendar order, joined: "Sunday, Tuesday"; all seven = "Any night". */
export function nightsLabel(nights: Weekday[]): string {
  const picked = WEEKDAYS.filter((d) => nights.includes(d.value));
  if (picked.length === WEEKDAYS.length) return 'Any night';
  return picked.map((d) => d.label).join(', ');
}

/** Games a player can pick, in the order players say them. */
export const GAMES: { value: GameType; label: string }[] = [
  { value: 'eight_ball', label: '8-ball' },
  { value: 'nine_ball', label: '9-ball' },
  { value: 'ten_ball', label: '10-ball' },
];

/** Games joined: "8-ball, 10-ball"; all three = "Any game". */
export function gamesLabel(games: GameType[]): string {
  const picked = GAMES.filter((g) => games.includes(g.value));
  if (picked.length === GAMES.length) return 'Any game';
  return picked.map((g) => g.label).join(', ');
}

/** A running league in words: "Sunday 9-ball", plus "(A)" when it has a division. */
export function leagueLabel(l: { day_of_week: Weekday; game_type: string; division: string | null }): string {
  const division = l.division?.trim();
  return `${dayLabel(l.day_of_week)} ${gameLabel(l.game_type)}${division ? ` (${division})` : ''}`;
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

/** The league operators by name: "Mike", "Mike and Ann", "Mike, Ann and Joe"; none = "the league operator". */
export function operatorNames(names: string[]): string {
  if (names.length === 0) return 'the league operator';
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}
