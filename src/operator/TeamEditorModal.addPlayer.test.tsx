/**
 * @fileoverview Edit Team's "+ Add a player" (Ed 2026-12-29): opens the
 * picker for the league's organization, without the people who can't be
 * added; a pick fills the first empty spot; the button goes once the roster
 * is full.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import type { PartialMember } from '@/types/member';

vi.mock('@/api/hooks', () => ({
  useCreateTeam: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateTeam: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useInviteStatuses: () => ({ getInviteStatus: () => null }),
  useLeagueById: () => ({ data: { organization_id: 'org-1' } }),
}));
const ROSTER = { data: [{ member_id: 'cap', is_captain: true }, { member_id: 'sam', is_captain: false }], isLoading: false };
vi.mock('@/api/hooks/useTeams', () => ({ useTeamRoster: () => ROSTER }));
vi.mock('@/hooks/useOperatorProfanityFilter', () => ({ useOperatorProfanityFilter: () => ({ shouldValidate: false }) }));
vi.mock('@/components/MemberCombobox', () => ({ MemberCombobox: () => null }));
vi.mock('@/components/PlayerNameLink', () => ({ PlayerNameLink: ({ playerName }: { playerName: string }) => <span>{playerName}</span> }));

// The dialog is tested on its own; here it reports what it was given and
// lets the test "pick" a player.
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
];

const renderEditor = (rosterSize: number) => render(
  <TeamEditorModal leagueId="lg-1" seasonId="s-1" rosterSize={rosterSize} lineupSize={3} venues={[]} leagueVenues={[]}
    members={members} defaultTeamName="Team 1" allTeams={[]}
    existingTeam={{ id: 't-1', team_name: 'Sharks', captain_id: 'cap', home_venue_id: null } as never}
    onSuccess={vi.fn()} onCancel={vi.fn()} />,
);

beforeEach(() => dialogProps.mockClear());

describe('Edit Team: + Add a player', () => {
  it('opens the picker for the organization, without the captain or current players', () => {
    renderEditor(5);
    fireEvent.click(screen.getByRole('button', { name: '+ Add a player' }));
    const last = dialogProps.mock.calls.at(-1)![0];
    expect(last).toMatchObject({ open: true, organizationId: 'org-1', teamName: 'Sharks', captainName: 'Cap Tain' });
    expect(last.excludeIds).toEqual(expect.arrayContaining(['cap', 'sam']));
  });

  it('a pick fills the next spot, with the player shown by name', () => {
    renderEditor(5);
    fireEvent.click(screen.getByRole('button', { name: '+ Add a player' }));
    fireEvent.click(screen.getByRole('button', { name: 'pick Pat' }));
    expect(screen.getByText(/Pat Ko/)).toBeTruthy();
    expect(screen.getByText(/3 of 5 players; a full lineup is 3\./)).toBeTruthy();
  });

  it('no Add button once the roster is full', () => {
    renderEditor(2); // captain + Sam = full
    expect(screen.queryByRole('button', { name: '+ Add a player' })).toBeNull();
  });
});
