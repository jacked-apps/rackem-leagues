/**
 * @fileoverview Edit Team and the Player Pool rule (Ed 2026-12-28): you must be
 * in the organization's pool to play there. Edit Team's save clears the roster
 * and re-adds everyone, so if anyone on it left the pool, Save must stop BEFORE
 * changing anything and say who. Otherwise it saves as usual.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const mockUpdate = vi.fn();
const mockLeft = vi.fn();
vi.mock('@/api/hooks', () => ({
  useCreateTeam: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateTeam: () => ({ mutateAsync: mockUpdate, isPending: false }),
  useInviteStatuses: () => ({ getInviteStatus: () => null }),
  useLeagueById: () => ({ data: { organization_id: 'org-1' } }),
}));
// One fixed object: a new array every render would re-run the editor's load forever.
const ROSTER = {
  data: [{ member_id: 'cap', is_captain: true }, { member_id: 'sam', is_captain: false }],
  isLoading: false,
};
vi.mock('@/api/hooks/useTeams', () => ({ useTeamRoster: () => ROSTER }));
vi.mock('@/hooks/useOperatorProfanityFilter', () => ({ useOperatorProfanityFilter: () => ({ shouldValidate: false }) }));
vi.mock('@/api/queries/playerPool', async (orig) => ({
  ...(await orig<typeof import('@/api/queries/playerPool')>()),
  fetchPlayersWhoLeftPool: (...a: unknown[]) => mockLeft(...a),
}));
vi.mock('@/components/MemberCombobox', () => ({ MemberCombobox: () => null }));
vi.mock('@/components/PlayerNameLink', () => ({ PlayerNameLink: ({ playerName }: { playerName: string }) => <span>{playerName}</span> }));

import { TeamEditorModal } from './TeamEditorModal';

const members = [
  { id: 'cap', first_name: 'Cap', last_name: 'Tain', system_player_number: 1, bca_member_number: null, user_id: 'u1' },
  { id: 'sam', first_name: 'Sam', last_name: 'Lee', system_player_number: 2, bca_member_number: null, user_id: 'u2' },
];

function renderEditor() {
  return render(
    <TeamEditorModal
      leagueId="lg-1" seasonId="s-1" rosterSize={5} lineupSize={3} venues={[]} leagueVenues={[]}
      members={members} defaultTeamName="Team 1" allTeams={[]}
      existingTeam={{ id: 't-1', team_name: 'Sharks', captain_id: 'cap', home_venue_id: null } as never}
      onSuccess={vi.fn()} onCancel={vi.fn()}
    />,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockUpdate.mockResolvedValue(undefined);
});

describe('Edit Team: players who left the Player Pool', () => {
  it('stops before saving and names who left', async () => {
    mockLeft.mockResolvedValue([{ member_id: 'sam', name: 'Sam Lee', organization_name: 'Valley League' }]);
    renderEditor();
    fireEvent.click(await screen.findByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByText(
      'Sam Lee left the Valley League Player Pool. They need to rejoin it before they can be added to a team.',
    )).toBeTruthy();
    expect(mockLeft).toHaveBeenCalledWith('lg-1', expect.arrayContaining(['cap', 'sam']));
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('saves as usual when nobody left', async () => {
    mockLeft.mockResolvedValue([]);
    renderEditor();
    fireEvent.click(await screen.findByRole('button', { name: 'Save Changes' }));
    await waitFor(() => expect(mockUpdate).toHaveBeenCalledTimes(1));
  });
});
