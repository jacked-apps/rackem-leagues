/**
 * @fileoverview Puts pinned conversations at the top of the Messages list
 * (join requests, onboarding 2.2), keeping each group's existing order.
 */

/**
 * @param list - conversations in their normal order (newest first).
 * @param pinned - ids to move to the top.
 * @returns a new list: pinned ones first, then the rest, each in list order.
 */
export function pinFirst<T extends { id: string }>(list: T[], pinned: { has: (id: string) => boolean }): T[] {
  return [...list.filter((c) => pinned.has(c.id)), ...list.filter((c) => !pinned.has(c.id))];
}
