/**
 * @fileoverview "Teams this season" in a player's name popover (onboarding
 * 2.7): each team with its league, or a plain "Not on a team this season".
 * Loads only while the popover is open.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderWithProviders, screen } from '@/test/utils';

const useTeams = vi.fn();
vi.mock('@/api/hooks/usePlayerCurrentTeams', () => ({
  usePlayerCurrentTeams: (id: string, open: boolean) => useTeams(id, open),
}));

import { PlayerCurrentTeams } from './PlayerCurrentTeams';

beforeEach(() => vi.clearAllMocks());

describe('PlayerCurrentTeams', () => {
  it('lists each team with its league, and loads only while open', () => {
    useTeams.mockReturnValue({
      data: [
        { teamId: 't1', teamName: 'Pocket Pounderz', leagueName: 'Tuesday 8-Ball' },
        { teamId: 't2', teamName: 'Rack Attack', leagueName: 'Sunday 9-Ball' },
      ],
      isLoading: false,
    });
    renderWithProviders(<PlayerCurrentTeams memberId="m1" open />);
    expect(useTeams).toHaveBeenCalledWith('m1', true);
    const items = screen.getAllByRole('listitem').map((li) => li.textContent);
    expect(items).toEqual(['Pocket Pounderz · Tuesday 8-Ball', 'Rack Attack · Sunday 9-Ball']);
  });

  it('says so when they are on no team', () => {
    useTeams.mockReturnValue({ data: [], isLoading: false });
    renderWithProviders(<PlayerCurrentTeams memberId="m1" open={false} />);
    expect(useTeams).toHaveBeenCalledWith('m1', false);
    expect(screen.getByText('Not on a team this season')).toBeTruthy();
  });
});
