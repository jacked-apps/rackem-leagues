/**
 * @fileoverview Edit Team's "+ Add a player" (Ed 2026-12-29/31): opens the
 * picker for the league's organization without people who can't be added; a
 * pick asks "Add X to your team?"; Confirm puts them at the BOTTOM of the
 * list and, on an existing team, saves right away with Edit Team staying
 * open; a refused save takes them back off and says why; Cancel adds nobody;
 * creating a new team only adds to the list; no button once full.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import type { PartialMember } from '@/types/member';

const mockUpdate = vi.fn();
vi.mock('@/api/hooks', () => ({
  useCreateTeam: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateTeam: () => ({ mutateAsync: mockUpdate, isPending: false }),
  useInviteStatuses: () => ({ getInviteStatus: () => null }),
  useLeagueById: () => ({ data: { organization_id: 'org-1' } }),
}));
// Sam, then a gap (a removed player), then Lee: a new player must go after Lee.
const START = [
  { member_id: 'cap', is_captain: true }, { member_id: 'sam', is_captain: false }, { member_id: 'lee', is_captain: false },
];
const ROSTER = { data: START, isLoading: false };
vi.mock('@/api/hooks/useTeams', () => ({ useTeamRoster: () => ROSTER }));
vi.mock('@/hooks/useOperatorProfanityFilter', () => ({ useOperatorProfanityFilter: () => ({ shouldValidate: false }) }));
const mockLeft = vi.fn();
vi.mock('@/api/queries/playerPool', async (orig) => ({
  ...(await orig<object>()),
  fetchPlayersWhoLeftPool: (...a: unknown[]) => mockLeft(...a),
}));
vi.mock('@/lib/toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/components/MemberCombobox', () => ({ MemberCombobox: () => null }));
vi.mock('@/components/PlayerNameLink', () => ({ PlayerNameLink: ({ playerName }: { playerName: string }) => <span data-testid="rostered">{playerName}</span> }));

// The picker window is tested on its own; here it reports what it was given
// and lets the test "pick" Pat.
const dialogProps = vi.fn();
const pat: PartialMember = { id: 'pat', first_name: 'Pat', last_name: 'Ko', system_player_number: 7, bca_member_number: null, user_id: 'u3' };
vi.mock('./AddRosterPlayerDialog', () => ({
  AddRosterPlayerDialog: (p: { open: boolean; onAdd: (m: PartialMember) => void }) => {
    dialogProps(p);
    return p.open ? <button onClick={() => p.onAdd(pat)}>pick Pat</button> : null;
  },
}));

import { TeamEditorModal } from './TeamEditorModal';

const members = [
  { id: 'cap', first_name: 'Cap', last_name: 'Tain', system_player_number: 1, bca_member_number: null, user_id: 'u1' },
  { id: 'sam', first_name: 'Sam', last_name: 'Lee', system_player_number: 2, bca_member_number: null, user_id: 'u2' },
  { id: 'lee', first_name: 'Lee', last_name: 'Ro', system_player_number: 3, bca_member_number: null, user_id: 'u4' },
];

const onSuccess = vi.fn();
const renderEditor = (rosterSize: number, editing = true) => render(
  <TeamEditorModal leagueId="lg-1" seasonId="s-1" rosterSize={rosterSize} lineupSize={3} venues={[]} leagueVenues={[]}
    members={members} defaultTeamName="Team 1" allTeams={[]}
    existingTeam={editing ? { id: 't-1', team_name: 'Sharks', captain_id: 'cap', home_venue_id: null } as never : undefined}
    onSuccess={onSuccess} onCancel={vi.fn()} />,
);
// Names as listed, without the player number the list adds (#P-00002).
const rostered = () => screen.getAllByTestId('rostered').map((n) => n.textContent!.replace(/ #P-\d+$/, ''));
const pickPat = () => {
  fireEvent.click(screen.getByRole('button', { name: '+ Add a player' }));
  fireEvent.click(screen.getByRole('button', { name: 'pick Pat' }));
};

beforeEach(() => {
  dialogProps.mockClear(); onSuccess.mockClear();
  mockUpdate.mockReset().mockResolvedValue({ id: 't-1' });
  mockLeft.mockReset().mockResolvedValue([]);
  ROSTER.data = START;
});

describe('Edit Team: + Add a player', () => {
  it('opens the picker for the organization, without the captain or current players', () => {
    renderEditor(6);
    fireEvent.click(screen.getByRole('button', { name: '+ Add a player' }));
    const last = dialogProps.mock.calls.at(-1)![0];
    expect(last).toMatchObject({ open: true, organizationId: 'org-1', teamName: 'Sharks', captainName: 'Cap Tain' });
    expect(last.excludeIds).toEqual(expect.arrayContaining(['cap', 'sam', 'lee']));
  });

  it('a pick asks first; Cancel adds nobody and saves nothing', () => {
    renderEditor(6);
    pickPat();
    expect(screen.getByText(/^Add Pat Ko .*to your team\?$/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(rostered()).toEqual(['Sam Lee', 'Lee Ro']);
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('Confirm: at the bottom, saved right away, Edit Team stays open', async () => {
    renderEditor(6);
    pickPat();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({
      teamId: 't-1', rosterPlayerIds: ['cap', 'sam', 'lee', 'pat'] })));
    expect(rostered()).toEqual(['Sam Lee', 'Lee Ro', 'Pat Ko']);
    expect(onSuccess).not.toHaveBeenCalled();
    expect(screen.getByText(/4 of 6 players/)).toBeTruthy();
  });

  it('after removing someone, a new player still goes to the bottom (not into the gap)', async () => {
    renderEditor(6);
    // The save refetches the roster in the database's own order; the list on
    // screen must not jump to it.
    mockUpdate.mockImplementation(async () => {
      ROSTER.data = [{ member_id: 'cap', is_captain: true }, { member_id: 'pat', is_captain: false }, { member_id: 'lee', is_captain: false }];
      return { id: 't-1' };
    });
    fireEvent.click(screen.getByRole('button', { name: /Remove Sam Lee/ }));
    pickPat();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(mockUpdate).toHaveBeenCalled());
    expect(rostered()).toEqual(['Lee Ro', 'Pat Ko']);
    expect(mockUpdate.mock.calls[0][0].rosterPlayerIds).toEqual(['cap', 'lee', 'pat']);
  });

  it('a refused save takes them back off and says why', async () => {
    mockLeft.mockResolvedValue([{ member_id: 'pat', name: 'Pat Ko', organization_name: 'Valley' }]);
    renderEditor(6);
    pickPat();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(screen.getByText('Pat Ko left the Valley Player Pool. They need to rejoin it before they can be added to a team.')).toBeTruthy());
    expect(rostered()).toEqual(['Sam Lee', 'Lee Ro']);
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('creating a new team: Confirm only adds to the list', async () => {
    renderEditor(6, false);
    pickPat();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(screen.queryByText(/^Add Pat Ko .*to your team\?$/)).toBeNull());
    expect(rostered()).toContain('Pat Ko');
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('no Add button once the roster is full', () => {
    renderEditor(3); // captain + Sam + Lee = full
    expect(screen.queryByRole('button', { name: '+ Add a player' })).toBeNull();
  });
});
