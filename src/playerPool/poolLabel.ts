/**
 * @fileoverview The one place that decides a Player Pool member's label (Ed,
 * 2026-12-01). First match wins:
 *
 *   1. On a team: Sharks (Sunday), Rack Pack (Tuesday)   on a team in a season
 *      that hasn't finished, in THIS organization. Beats everything: they stay
 *      in the pool and only the label changes.
 *   2. Past player       the LO hid them, or the player asked not to be contacted
 *   3. Returning         played here before AND asked to join again
 *   4. Invited           joined through the LO's link
 *   5. Prospect          found the organization in search and asked
 *   6. Staff             helps run it (and isn't on a team right now)
 *   7. Previous player   played here before, hasn't asked
 *
 * Always text (Ed is colorblind). Unit-tested in poolLabel.test.ts.
 */

import type { PlayerPoolMember } from './types';
import { dayLabel } from './poolText';

/** The kind of label, for sorting/filtering; `text` is what's shown. */
export type PoolLabelKind = 'on_team' | 'past' | 'returning' | 'invited' | 'prospect' | 'staff' | 'previous';

export interface PoolLabel {
  kind: PoolLabelKind;
  text: string;
}

/**
 * @param m - One member row from get_player_pool
 * @returns The label to show
 */
export function poolLabel(m: PlayerPoolMember): PoolLabel {
  if (m.current_teams.length > 0) {
    const teams = m.current_teams.map((t) => `${t.team_name} (${dayLabel(t.day_of_week)})`).join(', ');
    return { kind: 'on_team', text: `On a team: ${teams}` };
  }
  if (m.opted_out) return { kind: 'past', text: 'Past player (asked not to be contacted)' };
  if (m.hidden) return { kind: 'past', text: 'Past player' };
  const asked = m.source === 'prospect' || m.source === 'invited';
  if (asked && m.played_before) return { kind: 'returning', text: 'Returning' };
  if (m.source === 'invited') return { kind: 'invited', text: 'Invited' };
  if (m.source === 'prospect') return { kind: 'prospect', text: 'Prospect' };
  if (m.source === 'staff') return { kind: 'staff', text: 'Staff' };
  return { kind: 'previous', text: 'Previous player' };
}

/**
 * Whether a member is out of the normal view (shown only with "Show hidden").
 * On a team beats hidden, matching the label order.
 */
export function isHiddenFromView(m: PlayerPoolMember): boolean {
  return poolLabel(m).kind === 'past';
}
