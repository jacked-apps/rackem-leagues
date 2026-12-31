/**
 * @fileoverview Manage Players on the new picker (Ed 2026-12-31): the field
 * searches this organization with Player Pool / All players chips, and a pick
 * loads that player's details and shows their name in the field.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { PartialMember } from '@/types/member';

const details = vi.fn();
vi.mock('@/api/queries/players', () => ({
  fetchPlayerDetails: (...a: unknown[]) => details(...a),
  updatePlayerStartingHandicaps: vi.fn(),
  isPlayerAuthorized: () => true,
}));
vi.mock('@/supabaseClient', () => ({ supabase: { rpc: () => Promise.resolve({ data: null, error: null }) } }));
vi.mock('@/api/hooks/useUserProfile', () => ({ useIsDeveloper: () => false }));
vi.mock('@/api/queries/operators', () => ({ getAllLeagueOperators: () => Promise.resolve([]) }));
vi.mock('@/api/hooks/useOrganizationInvites', () => ({ useOrganizationInvites: () => ({ data: [], isLoading: false }) }));
vi.mock('@/operator/components/AuthorizeNewPlayersCard', () => ({ AuthorizeNewPlayersCard: () => null }));
vi.mock('@/operator/components/PendingInvitesList', () => ({ PendingInvitesList: () => null }));
vi.mock('@/operator/components/OrgPlaceholdersCard', () => ({ OrgPlaceholdersCard: () => null }));
vi.mock('@/components/PlayerNameLink', () => ({ PlayerNameLink: () => null }));
vi.mock('@/components/PageHeader', () => ({ PageHeader: () => null }));
vi.mock('@/operator/components/RecordDuesModal', () => ({ RecordDuesModal: () => null }));

const fieldProps = vi.fn();
const pat: PartialMember = { id: 'pat', first_name: 'Pat', last_name: 'Ko', system_player_number: 7, bca_member_number: null, user_id: 'u' };
vi.mock('@/components/playerPicker/PlayerPickerField', () => ({
  PlayerPickerField: (p: { selectedName: string | null; onPick: (m: PartialMember) => void }) => {
    fieldProps(p);
    return <button onClick={() => p.onPick(pat)}>{p.selectedName ?? 'pick'}</button>;
  },
}));

import { PlayerManagement } from './PlayerManagement';

describe('Manage Players: the player picker', () => {
  it('searches this organization with both chips; a pick loads that player', async () => {
    details.mockResolvedValue({ data: {
      id: 'pat', user_id: 'u', first_name: 'Pat', last_name: 'Ko', nickname: null, system_player_number: 7,
      bca_member_number: null, role: null, phone: null, email: null, membership_paid_date: null,
      starting_handicap_3v3: 0, starting_handicap_5v5: 40, teams: [],
      gameCounts: { total: 20, eight_ball: 10, nine_ball: 10, ten_ball: 0 },
      handicaps: { eight_ball_points: null, eight_ball_percentage: null, nine_ball_points: null, nine_ball_percentage: null, ten_ball_points: null, ten_ball_percentage: null },
    }, error: null });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/org/org-1/players']}>
          <Routes><Route path="/org/:orgId/players" element={<PlayerManagement />} /></Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(fieldProps.mock.calls.at(-1)![0]).toMatchObject({ organizationId: 'org-1', scopes: ['pool', 'all'], selectedName: null });
    fireEvent.click(screen.getByRole('button', { name: 'pick' }));
    await waitFor(() => expect(details).toHaveBeenCalledWith('pat', 'org-1'));
    await waitFor(() => expect(fieldProps.mock.calls.at(-1)![0].selectedName).toBe('Pat Ko'));
  });
});
