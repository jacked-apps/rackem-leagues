/**
 * @fileoverview Tests for NoTeamsCard — My Teams' empty state must give a
 * member with no team a next step (how to get on a team, Find a League first,
 * and the way to Home), not just "you're not on any teams".
 */

import { describe, it, expect } from 'vitest';
import { renderWithProviders, screen, fireEvent } from '@/test/utils';
import { NoTeamsCard } from './NoTeamsCard';

describe('NoTeamsCard', () => {
  it('says how a player gets onto a team', () => {
    renderWithProviders(<NoTeamsCard />, { initialRoute: '/my-teams' });
    expect(screen.getByText("You're not on any teams yet")).toBeInTheDocument();
    expect(screen.getByText(/point it at their team's QR code/i)).toBeInTheDocument();
  });

  it('sends the member to the Home page for more options', () => {
    renderWithProviders(<NoTeamsCard />, { initialRoute: '/my-teams' });
    fireEvent.click(screen.getByRole('button', { name: /more options on the home page/i }));
    expect(window.location.pathname).toBe('/');
  });

  it('offers Scan a QR code first, for joining at the venue (Ed 2026-12-27)', () => {
    renderWithProviders(<NoTeamsCard />, { initialRoute: '/my-teams' });
    const buttons = screen.getAllByRole('button').map((b) => b.textContent);
    expect(buttons[0]).toMatch(/scan a qr code/i);
  });

  it('sends the member to Find a League (Ed 2026-12-22)', () => {
    renderWithProviders(<NoTeamsCard />, { initialRoute: '/my-teams' });
    fireEvent.click(screen.getByRole('button', { name: /find a league/i }));
    expect(window.location.pathname).toBe('/find');
  });
});
