/**
 * @fileoverview The Player Pool label rule, from Ed's decisions (plan,
 * 2026-12-01): first match wins — On a team, Past player, Returning,
 * Invited, Prospect, Previous player.
 */

import { describe, it, expect } from 'vitest';
import { poolLabel, isHiddenFromView } from './poolLabel';
import type { PlayerPoolMember } from './types';

function member(over: Partial<PlayerPoolMember>): PlayerPoolMember {
  return {
    member_id: 'm', first_name: 'A', last_name: 'B', nickname: null, phone: '', email: '',
    has_account: true, played_before: false, last_played: null, current_teams: [], source: null,
    owner_note: null, hidden: false,
    opted_out: false, requested_at: null, ...over,
  };
}

const ON_TWO_TEAMS = [
  { team_name: 'Sharks', day_of_week: 'sunday' as const },
  { team_name: 'Rack Pack', day_of_week: 'tuesday' as const },
];

describe('poolLabel', () => {
  // Ed 2026-12-28: staff are in the pool; one not on a team shows as Staff.
  it('a staff member not on a team is "Staff"; on a team, the team wins', () => {
    expect(poolLabel(member({ source: 'staff', played_before: true }))).toEqual({ kind: 'staff', text: 'Staff' });
    expect(poolLabel(member({ source: 'staff', current_teams: ON_TWO_TEAMS })).kind).toBe('on_team');
  });

  it('lists every current team, and beats being hidden', () => {
    expect(poolLabel(member({ current_teams: ON_TWO_TEAMS, hidden: true, played_before: true })))
      .toEqual({ kind: 'on_team', text: 'On a team: Sharks (Sunday), Rack Pack (Tuesday)' });
  });

  it('hidden is "Past player", even for someone who asked', () => {
    expect(poolLabel(member({ hidden: true, source: 'invited' })).text).toBe('Past player');
  });

  it('a player who opted out is a past player who asked not to be contacted', () => {
    expect(poolLabel(member({ opted_out: true, source: 'prospect' })).text)
      .toBe('Past player (asked not to be contacted)');
  });

  it('played before and asked again is "Returning", by link or by search', () => {
    expect(poolLabel(member({ played_before: true, source: 'invited' })).text).toBe('Returning');
    expect(poolLabel(member({ played_before: true, source: 'prospect' })).text).toBe('Returning');
  });

  it('new through the link is "Invited"; new through search is "Prospect"', () => {
    expect(poolLabel(member({ source: 'invited' })).text).toBe('Invited');
    expect(poolLabel(member({ source: 'prospect' })).text).toBe('Prospect');
  });

  it('played before and never asked is "Previous player" (with or without a note row)', () => {
    expect(poolLabel(member({ played_before: true })).text).toBe('Previous player');
    expect(poolLabel(member({ played_before: true, source: 'previous', owner_note: 'x' })).text).toBe('Previous player');
  });

  it('only past players are out of the normal view', () => {
    expect(isHiddenFromView(member({ hidden: true }))).toBe(true);
    expect(isHiddenFromView(member({ hidden: true, current_teams: ON_TWO_TEAMS }))).toBe(false);
    expect(isHiddenFromView(member({ source: 'prospect' }))).toBe(false);
  });
});
