/**
 * @fileoverview Filtering and sorting rules for the LO's Player Pool screen:
 * past players are out of view unless "Show hidden" is on, name search matches
 * first / last / nickname, "last played" puts the most recent first (asking to
 * join counts), and "name" sorts by last name.
 */

import { describe, it, expect } from 'vitest';
import { viewPoolMembers, hiddenCount } from './poolView';
import type { PlayerPoolMember } from './types';

function m(id: string, over: Partial<PlayerPoolMember>): PlayerPoolMember {
  return {
    member_id: id, first_name: id, last_name: id, nickname: null, phone: '', email: '',
    has_account: true, played_before: false, last_played: null, current_teams: [], source: null,
    nights: [], looking_for: null, player_note: null, owner_note: null, hidden: false,
    opted_out: false, requested_at: null, ...over,
  };
}

const old = m('Old', { last_name: 'Adams', played_before: true, last_played: { season_name: 'Fall', end_date: '2024-11-01' } });
const recent = m('Recent', { last_name: 'Zane', played_before: true, last_played: { season_name: 'Spring', end_date: '2026-04-20' } });
const asked = m('Asked', { last_name: 'Moore', nickname: 'Slick', source: 'prospect', requested_at: '2026-11-30T10:00:00Z' });
const hidden = m('Gone', { last_name: 'Brown', hidden: true, played_before: true });
const ALL = [old, recent, asked, hidden];
const ids = (rows: PlayerPoolMember[]) => rows.map((r) => r.member_id);

describe('viewPoolMembers', () => {
  it('leaves past players out unless Show hidden is on', () => {
    expect(ids(viewPoolMembers(ALL, { search: '', showHidden: false, sort: 'name' }))).not.toContain('Gone');
    expect(ids(viewPoolMembers(ALL, { search: '', showHidden: true, sort: 'name' }))).toContain('Gone');
  });

  it('"last played" puts the most recent first, and asking to join counts as recent', () => {
    expect(ids(viewPoolMembers(ALL, { search: '', showHidden: false, sort: 'last_played' })))
      .toEqual(['Asked', 'Recent', 'Old']);
  });

  it('"name" sorts by last name', () => {
    expect(ids(viewPoolMembers(ALL, { search: '', showHidden: true, sort: 'name' })))
      .toEqual(['Old', 'Gone', 'Asked', 'Recent']);
  });

  it('search matches a nickname, and finds hidden people only when shown', () => {
    expect(ids(viewPoolMembers(ALL, { search: ' slick', showHidden: false, sort: 'name' }))).toEqual(['Asked']);
    expect(ids(viewPoolMembers(ALL, { search: 'brown', showHidden: false, sort: 'name' }))).toEqual([]);
    expect(ids(viewPoolMembers(ALL, { search: 'brown', showHidden: true, sort: 'name' }))).toEqual(['Gone']);
  });

  it('counts the hidden', () => {
    expect(hiddenCount(ALL)).toBe(1);
  });
});
