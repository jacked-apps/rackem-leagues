/**
 * @fileoverview A player's code opened with a phone's own camera lands here:
 * a note that captains scan it from Edit Team. It adds nobody to anything.
 */
import { describe, it, expect } from 'vitest';
import { renderWithProviders, screen } from '@/test/utils';
import { PlayerCodeInfoPage } from './PlayerCodeInfoPage';

describe('PlayerCodeInfoPage', () => {
  it("says it's a player's code and where a captain scans it", () => {
    renderWithProviders(<PlayerCodeInfoPage />);
    expect(screen.getByText("This is a player's code")).toBeInTheDocument();
    expect(screen.getByText(/open Edit Team on your team and tap Scan player/)).toBeInTheDocument();
  });
});
