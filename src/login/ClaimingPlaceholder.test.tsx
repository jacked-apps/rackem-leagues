/**
 * @fileoverview "Claiming a placeholder profile" (Ed 2026-12-23): says it's a
 * placeholder, counts games per league in words, and says "No games played
 * yet" when there are none. No bare "Has played games" or context-free
 * handicap.
 */
import { describe, it, expect, vi } from 'vitest';
import { renderWithProviders, screen } from '@/test/utils';

const fetchGames = vi.fn();
vi.mock('@/api/queries/placeholderGames', () => ({ fetchPlaceholderGames: (id: string) => fetchGames(id) }));

import { ClaimingPlaceholder } from './ClaimingPlaceholder';

describe('ClaimingPlaceholder', () => {
  it('names it a placeholder and counts games per league', async () => {
    fetchGames.mockResolvedValue([
      { leagueName: 'Tuesday 8-Ball', games: 23 },
      { leagueName: 'Sunday 9-Ball', games: 1 },
    ]);
    renderWithProviders(<ClaimingPlaceholder memberId="m1" firstName="Dennis" lastName="Wable" nickname="Dee" />);
    expect(screen.getByText(/Claiming a placeholder profile/)).toBeTruthy();
    expect(screen.getByText('Dennis "Dee" Wable')).toBeTruthy();
    expect(await screen.findByText('Dennis has played 23 games in Tuesday 8-Ball')).toBeTruthy();
    expect(screen.getByText('Dennis has played 1 game in Sunday 9-Ball')).toBeTruthy();
    expect(fetchGames).toHaveBeenCalledWith('m1');
    expect(screen.queryByText(/Handicap/)).toBeNull();
  });

  it('says so when there are no games', async () => {
    fetchGames.mockResolvedValue([]);
    renderWithProviders(<ClaimingPlaceholder memberId="m2" firstName="Dennis" lastName="Wable" />);
    expect(await screen.findByText('No games played yet')).toBeTruthy();
  });
});
