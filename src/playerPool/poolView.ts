/**
 * @fileoverview Filtering and sorting for the LO's Player Pool screen. Pure,
 * so the rules are unit-tested (poolView.test.ts) apart from the page.
 */

import type { PlayerPoolMember } from './types';
import { isHiddenFromView } from './poolLabel';

export type PoolSort = 'last_played' | 'name';

export interface PoolViewOptions {
  /** Name search (first, last or nickname); blank = everyone. */
  search: string;
  /** Include past players (hidden / opted out). */
  showHidden: boolean;
  sort: PoolSort;
}

const fullName = (m: PlayerPoolMember) => `${m.first_name} ${m.last_name}`;

/**
 * The rows to show, in order.
 *
 * Sort "last played" puts people who asked recently and people who played
 * most recently first; someone who never played sorts by when they asked.
 * Ties fall back to name, so the order never jumps around.
 */
export function viewPoolMembers(members: PlayerPoolMember[], opts: PoolViewOptions): PlayerPoolMember[] {
  const q = opts.search.trim().toLowerCase();
  const shown = members.filter((m) => {
    if (!opts.showHidden && isHiddenFromView(m)) return false;
    if (!q) return true;
    return [fullName(m), m.nickname ?? ''].some((s) => s.toLowerCase().includes(q));
  });
  const byName = (a: PlayerPoolMember, b: PlayerPoolMember) =>
    a.last_name.localeCompare(b.last_name) || a.first_name.localeCompare(b.first_name);
  const recency = (m: PlayerPoolMember) => {
    const dates = [m.last_played?.end_date, m.requested_at?.slice(0, 10)].filter(Boolean) as string[];
    return dates.sort().pop() ?? '';
  };
  return [...shown].sort((a, b) =>
    opts.sort === 'name' ? byName(a, b) : recency(b).localeCompare(recency(a)) || byName(a, b),
  );
}

/** How many past players are out of the normal view (for "Show hidden (3)"). */
export function hiddenCount(members: PlayerPoolMember[]): number {
  return members.filter(isHiddenFromView).length;
}
