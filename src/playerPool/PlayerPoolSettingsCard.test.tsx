/**
 * @fileoverview Tests for the LO's Player Pool card: the open/closed state is
 * spelled out in words (Ed is colorblind), the switch saves the opposite
 * state, the share link carries the pool's token, and a non-staff caller
 * (no pool returned) sees nothing.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render as rtlRender, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PlayerPoolSettingsCard } from './PlayerPoolSettingsCard';

/** The card links to the Player Pool screen, so it needs a router. */
const render = (ui: React.ReactElement) => rtlRender(<MemoryRouter>{ui}</MemoryRouter>);

const mutate = vi.fn();
let pool: { poolId: string; isOpen: boolean; joinToken: string } | null = null;

vi.mock('@/api/hooks/usePlayerPool', () => ({
  useOrganizationPlayerPool: () => ({ data: pool, isLoading: false }),
  useSetPlayerPoolOpen: () => ({ mutate, isPending: false }),
}));

describe('PlayerPoolSettingsCard', () => {
  beforeEach(() => {
    mutate.mockReset();
    pool = { poolId: 'pool-1', isOpen: true, joinToken: 'tok-123' };
  });

  it('says "Open" in words and closes the pool when switched', () => {
    render(<PlayerPoolSettingsCard organizationId="org-1" organizationName="Valley League" />);
    expect(screen.getByText('Open')).toBeTruthy();
    expect(screen.getByText('Players can find your organization in search.')).toBeTruthy();
    fireEvent.click(screen.getByRole('switch', { name: 'Let players find my organization in search' }));
    expect(mutate).toHaveBeenCalledWith({ poolId: 'pool-1', isOpen: false }, expect.anything());
  });

  it('says "Closed" and that only the link works when the pool is closed', () => {
    pool = { poolId: 'pool-1', isOpen: false, joinToken: 'tok-123' };
    render(<PlayerPoolSettingsCard organizationId="org-1" organizationName="Valley League" />);
    expect(screen.getByText('Closed')).toBeTruthy();
    expect(screen.getByText('Hidden from search. Only people with your link can join.')).toBeTruthy();
  });

  it('shares a link that carries the pool token', () => {
    render(<PlayerPoolSettingsCard organizationId="org-1" organizationName="Valley League" />);
    expect(screen.getByDisplayValue(`${window.location.origin}/pool/join/tok-123`)).toBeTruthy();
  });

  it('links to the Player Pool screen for this organization', () => {
    render(<PlayerPoolSettingsCard organizationId="org-1" organizationName="Valley League" />);
    expect(screen.getByText('Open the Player Pool').closest('a')?.getAttribute('href')).toBe('/player-pool/org-1');
  });

  it('renders nothing for someone who is not staff', () => {
    pool = null;
    const { container } = render(<PlayerPoolSettingsCard organizationId="org-1" organizationName="Valley League" />);
    expect(container.innerHTML).toBe('');
  });
});
