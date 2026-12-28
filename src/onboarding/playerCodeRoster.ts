/**
 * @fileoverview Player codes in Edit Team (Ed 2026-12-28): the words the
 * scanner shows, and where a scanned player goes in the roster.
 *
 * Kept out of the components so they can be shared and tested on their own.
 */

/** The lines shown under the Edit Team scanner's camera. */
export const SCAN_PLAYER_TEXT = {
  notPlayerCode: "That isn't a player code. Ask the player to open My player code on their profile.",
  closed: "That code isn't open anymore. Ask the player to open My player code again.",
  failed: "Couldn't check that code. Check your connection and try again.",
  checking: 'Checking the code…',
};

/** Where a scanned player goes, or why they can't. */
export type ScannedPlacement =
  | { ok: true; index: number }
  | { ok: false; message: string };

/**
 * Pick the roster slot for a scanned player.
 *
 * The editor's `playerIds` are the roster slots after the captain ('' =
 * empty). There are `rosterSize - 1` of them at most, because the captain
 * takes one spot.
 *
 * @param playerIds - the editor's current slots
 * @param captainId - the team's captain ('' if none picked yet)
 * @param rosterSize - the league's roster limit, captain included
 * @param memberId - the scanned player
 * @param name - the scanned player's name, for the messages
 * @returns the slot to fill, or a plain reason it can't happen
 */
export function placeScannedPlayer(
  playerIds: string[],
  captainId: string,
  rosterSize: number,
  memberId: string,
  name: string,
): ScannedPlacement {
  if (memberId === captainId || playerIds.includes(memberId)) {
    return { ok: false, message: `${name} is already on this roster.` };
  }
  const cap = Math.max(0, rosterSize - 1);
  for (let i = 0; i < cap; i++) {
    if (!playerIds[i]) return { ok: true, index: i };
  }
  return { ok: false, message: `The roster is full (${rosterSize} players). Remove someone to add ${name}.` };
}
