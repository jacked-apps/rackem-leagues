/**
 * @fileoverview Where a newly added player goes in the roster list (Ed
 * 2026-12-31): always at the bottom, so the captain sees who they just added.
 * Filling the first empty spot instead put them mid-list whenever an earlier
 * removal had left a gap.
 */

/**
 * @param ids The roster spots (captain excluded), '' for an empty spot.
 * @param newId The player being added.
 * @returns The same number of spots: everyone already there, in order, then
 *   the new player, then empty spots.
 * @example appendToRoster(['a', '', 'b', ''], 'c') // ['a', 'b', 'c', '']
 */
export function appendToRoster(ids: string[], newId: string): string[] {
  const filled = [...ids.filter((id) => id !== ''), newId];
  return [...filled, ...Array(Math.max(0, ids.length - filled.length)).fill('')];
}
