/**
 * @fileoverview Tests for the LO's Player Pool screen: each person shows a
 * label in words, contact links, Hide / Bring back and the private note save
 * to the right pool and person, past players appear only with Show hidden, a
 * player who opted out shows no contact info and can't be brought back, and
 * the name search narrows the list. The "Invite players" card carries the
 * pool's link (open while the pool is empty, folded once it has people).
 * Onboarding 2.6: each person has Put on a team (opens the team window for
 * them) and, with an account, Message (opens a chat with them).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import PlayerPoolPage from './PlayerPoolPage';
import type { PlayerPoolMember } from './types';

const mutate = vi.fn();
const toastSuccess = vi.fn();
const toastError = vi.fn();
let orgPool: { poolId: string; isOpen: boolean; joinToken: string } | null;
let members: PlayerPoolMember[];

vi.mock('@/lib/toast', () => ({ toast: { success: (m: string) => toastSuccess(m), error: (m: string) => toastError(m) } }));
vi.mock('@/components/PageHeader', () => ({ PageHeader: ({ title }: { title: string }) => <h1>{title}</h1> }));
const openChat = vi.fn();
const navigate = vi.fn();
vi.mock('@/api/hooks', () => ({ useMemberId: () => 'me' }));
vi.mock('@/api/mutations/conversations', () => ({
  createOrOpenConversation: (p: unknown) => openChat(p),
}));
vi.mock('react-router-dom', async (orig) => ({
  ...(await orig<typeof import('react-router-dom')>()),
  useNavigate: () => navigate,
}));
vi.mock('./PutOnTeamDialog', () => ({
  PutOnTeamDialog: ({ member }: { member: { id: string; name: string } | null }) =>
    member ? <p>placing {member.id} {member.name}</p> : null,
}));
vi.mock('@/api/hooks/useOrganizations', () => ({
  useOrganization: () => ({ organization: { organization_name: 'Valley League' }, loading: false }),
}));
vi.mock('./PoolInviteShare', () => ({
  PoolInviteShare: ({ organizationName, joinToken }: { organizationName: string; joinToken: string }) => (
    <p>invite to {organizationName} with {joinToken}</p>
  ),
}));
vi.mock('@/api/hooks/usePlayerPool', () => ({
  useOrganizationPlayerPool: () => ({ data: orgPool, isLoading: false, isError: false }),
  usePlayerPoolMembers: () => ({ data: members, isLoading: false, isError: false }),
  useSetPoolMember: () => ({ mutate, isPending: false }),
}));

function m(over: Partial<PlayerPoolMember>): PlayerPoolMember {
  return {
    member_id: 'x', first_name: 'X', last_name: 'X', nickname: null, phone: '', email: '',
    has_account: true, played_before: false, last_played: null, current_teams: [], source: null,
    owner_note: null, hidden: false,
    opted_out: false, requested_at: null, ...over,
  };
}

const PAT = m({ member_id: 'pat', first_name: 'Pat', last_name: 'Lee', phone: '555-0101', email: 'pat@x.com',
  source: 'prospect' });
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
    orgPool = { poolId: 'pool-1', isOpen: true, joinToken: 't' };
    toastSuccess.mockReset();
    toastError.mockReset();
  });

  it("an empty pool shows the Invite players card open, with the organization's link", () => {
    members = [];
    renderPage();
    expect(screen.getByText('Invite players')).toBeTruthy();
    expect(screen.getByText('invite to Valley League with t')).toBeTruthy();
  });

  it('once the pool has people, the invite card is folded until tapped', () => {
    renderPage();
    expect(screen.queryByText('invite to Valley League with t')).toBeNull();
    fireEvent.click(screen.getByText('Invite players'));
    expect(screen.getByText('invite to Valley League with t')).toBeTruthy();
  });

  it('Put on a team opens the team window for that person', () => {
    renderPage();
    const [first] = screen.getAllByRole('button', { name: 'Put on a team' });
    fireEvent.click(first);
    expect(screen.getByText('placing pat Pat Lee')).toBeTruthy();
  });

  it('Message opens a chat with them; not for someone with no account or who opted out', async () => {
    members = [PAT, m({ member_id: 'pp', first_name: 'No', last_name: 'Account', has_account: false }), QUIT];
    openChat.mockResolvedValue({ conversationId: 'c42' });
    renderPage();
    const buttons = screen.getAllByRole('button', { name: 'Message' });
    expect(buttons).toHaveLength(1);
    fireEvent.click(buttons[0]);
    await vi.waitFor(() => expect(navigate).toHaveBeenCalledWith('/messages/c42'));
    expect(openChat).toHaveBeenCalledWith({ userId1: 'me', userId2: 'pat' });
  });

  it('shows a prospect with their label and contact links', () => {
    renderPage();
    expect(screen.getByText('Prospect')).toBeTruthy();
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

  it('says "Note saved." only when the save went through, and shows an error when it was refused', () => {
    members = [PAT];
    renderPage();
    fireEvent.change(screen.getByLabelText('Private note about Pat'), { target: { value: 'x' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }));
    mutate.mock.calls[0][1].onSuccess({ ok: false, reason: 'not_allowed' });
    expect(toastSuccess).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith('Could not save. Please try again.');
    mutate.mock.calls[0][1].onSuccess({ ok: true, reason: 'saved' });
    expect(toastSuccess).toHaveBeenCalledWith('Note saved.');
  });

  it("tells someone who doesn't manage this organization, instead of a blank page", () => {
    orgPool = null;
    members = undefined as unknown as PlayerPoolMember[];
    renderPage();
    expect(screen.getByText("You don't manage this organization's Player Pool.")).toBeTruthy();
  });
});
