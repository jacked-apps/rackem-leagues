/**
 * @fileoverview The kinds of QR code the app shows (Ed 2026-12-29). Every code
 * stands for ONE thing; the screen that scans it decides what to do with it:
 *
 * - website:      the app itself           (open it)
 * - organization: an organization's pool   (join its Player Pool)
 * - team:         a team                   (ask to join it)
 * - tournament:   a tournament             (sign up for it)
 * - room:         a Game Room              (take a seat)
 * - player:       a player, incl. a placeholder (a captain adds them; a new
 *                 user claims a placeholder) - the code's purpose decides.
 */

/** What a QR code stands for. */
export type CodeKind = 'website' | 'organization' | 'team' | 'tournament' | 'room' | 'player';

/** The word shown before a code's name, e.g. "Team". */
export const KIND_LABEL: Record<CodeKind, string> = {
  website: 'Website',
  organization: 'Organization',
  team: 'Team',
  tournament: 'Tournament',
  room: 'Room',
  player: 'Player',
};

/**
 * The title every code shows: what it stands for, then which one.
 * @example codeTitle('team', 'Sharks') // "Team: Sharks"
 */
export function codeTitle(kind: CodeKind, name: string): string {
  return `${KIND_LABEL[kind]}: ${name}`;
}
