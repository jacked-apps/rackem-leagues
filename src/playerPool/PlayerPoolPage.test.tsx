/**
 * @fileoverview Tests for the LO's Player Pool screen: each person shows a
 * label in words, contact links, Hide / Bring back and the private note save
 * to the right pool and person, past players appear only with Show hidden, a
 * player who opted out shows no contact info and can't be brought back, and
 * the name search narrows the list.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import PlayerPoolPage from './PlayerPoolPage';
import type { PlayerPoolMember } from './types';

const mutate = vi.fn();
let members: PlayerPoolMember[];

vi.mock('@/components/PageHeader', () => ({ PageHeader: ({ title }: { title: string }) => <h1>{title}</h1> }));
vi.mock('@/api/hooks/usePlayerPool', () => ({
  useOrganizationPlayerPool: () => ({ data: { poolId: 'pool-1', isOpen: true, joinToken: 't' } }),
  usePlayerPoolMembers: () => ({ data: members, isLoading: false, isError: false }),
  useSetPoolMember: () => ({ mutate, isPending: false }),
}));

function m(over: Partial<PlayerPoolMember>): PlayerPoolMember {
  return {
    member_id: 'x', first_name: 'X', last_name: 'X', nickname: null, phone: '', email: '',
    has_account: true, played_before: false, last_played: null, current_teams: [], source: null,
    nights: [], looking_for: null, player_note: null, owner_note: null, hidden: false,
    opted_out: false, requested_at: null, ...over,
  };
}

const PAT = m({ member_id: 'pat', first_name: 'Pat', last_name: 'Lee', phone: '555-0101', email: 'pat@x.com',
  source: 'prospect', nights: ['tuesday'], looking_for: 'need_team', player_note: 'new in town' });
const GONE = m({ member_id: 'gone', first_name: 'Dale', last_name: 'Ray', hidden: true, played_before: true });
const QUIT = m({ member_id: 'quit', first_name: 'Sue', last_name: 'Fox', opted_out: true, phone: '555-0199' });

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/player-pool/org-1']}>
      <Routes><Route path="/player-pool/:orgId" element={<PlayerPoolPage />} /></Routes>
    </MemoryRouter>,
  );
}

describe('PlayerPoolPage', () => {
  beforeEach(() => {
    mutate.mockReset();
    members = [PAT, GONE, QUIT];
  });

  it('shows a prospect with their label, answers, note and contact links', () => {
    renderPage();
    expect(screen.getByText('Prospect')).toBeTruthy();
    expect(screen.getByText('Nights: Tuesday · I need a team')).toBeTruthy();
    expect(screen.getByText('Their note: new in town')).toBeTruthy();
    expect(screen.getByText('555-0101').getAttribute('href')).toBe('tel:555-0101');
    expect(screen.getByText('pat@x.com').getAttribute('href')).toBe('mailto:pat@x.com');
  });

  it('keeps past players out until Show hidden is on, and counts them', () => {
    renderPage();
    expect(screen.queryByText('Dale Ray')).toBeNull();
    fireEvent.click(screen.getByLabelText('Show hidden (2)'));
    expect(screen.getByText('Dale Ray')).toBeTruthy();
    expect(screen.getByText('Past player (asked not to be contacted)')).toBeTruthy();
  });

  it('Hide and Bring back save for the right pool and person', () => {
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'Hide' }));
    expect(mutate).toHaveBeenCalledWith({ poolId: 'pool-1', memberId: 'pat', hidden: true }, expect.anything());
    fireEvent.click(screen.getByLabelText('Show hidden (2)'));
    fireEvent.click(screen.getByRole('button', { name: 'Bring back' }));
    expect(mutate).toHaveBeenLastCalledWith({ poolId: 'pool-1', memberId: 'gone', hidden: false }, expect.anything());
  });

  it('someone who opted out shows no phone and cannot be brought back', () => {
    members = [QUIT];
    renderPage();
    fireEvent.click(screen.getByLabelText('Show hidden (1)'));
    expect(screen.getByText('Sue Fox')).toBeTruthy();
    expect(screen.queryByText('555-0199')).toBeNull();
    expect(screen.queryByRole('button', { name: /Bring back|Hide/ })).toBeNull();
  });

  it('saves the private note, trimmed', () => {
    members = [PAT];
    renderPage();
    fireEvent.change(screen.getByLabelText('Private note about Pat'), { target: { value: ' good 8-ball ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }));
    expect(mutate).toHaveBeenCalledWith({ poolId: 'pool-1', memberId: 'pat', ownerNote: 'good 8-ball' }, expect.anything());
  });

  it('name search narrows the list', () => {
    members = [PAT, m({ member_id: 'kim', first_name: 'Kim', last_name: 'Wu', source: 'invited' })];
    renderPage();
    fireEvent.change(screen.getByLabelText('Find a player'), { target: { value: 'kim' } });
    expect(screen.getByText('Kim Wu')).toBeTruthy();
    expect(screen.queryByText('Pat Lee')).toBeNull();
  });
});
