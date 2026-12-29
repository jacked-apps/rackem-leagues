/**
 * @fileoverview The Player Picker's layers (Ed 2026-12-29): base search over
 * the pool; chips only when more than one scope is allowed; an actions slot;
 * excluded people never listed; a tap reports the player.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import type { PartialMember } from '@/types/member';

const search = vi.fn();
vi.mock('@/api/hooks/usePlayerSearch', () => ({ usePlayerSearch: (...a: unknown[]) => search(...a) }));

import { PlayerPicker } from './PlayerPicker';

const sam: PartialMember = { id: 'sam', first_name: 'Sam', last_name: 'Lee', system_player_number: 42, bca_member_number: null, user_id: 'u1' };
const pat: PartialMember = { id: 'pat', first_name: 'Pat', last_name: 'Ko', system_player_number: 7, bca_member_number: null, user_id: null };

beforeEach(() => {
  search.mockReset();
  search.mockReturnValue({ data: [sam, pat], isFetching: false, isError: false });
});

describe('PlayerPicker', () => {
  it('searches the pool by default, with no chips; a tap reports the player', () => {
    const onPick = vi.fn();
    render(<PlayerPicker organizationId="org-1" onPick={onPick} />);
    expect(search).toHaveBeenLastCalledWith({ query: '', scope: 'pool', organizationId: 'org-1' }, true);
    expect(screen.queryByRole('group', { name: 'Search in' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Sam Lee/ }));
    expect(onPick).toHaveBeenCalledWith(sam);
  });

  it('with two scopes, shows chips and switches the search to All players', () => {
    render(<PlayerPicker organizationId="org-1" onPick={vi.fn()} scopes={['pool', 'all']} />);
    fireEvent.click(screen.getByRole('button', { name: 'All players' }));
    expect(search).toHaveBeenLastCalledWith({ query: '', scope: 'all', organizationId: 'org-1' }, true);
    expect(screen.getByRole('button', { name: 'All players' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('never lists excluded people, and marks placeholders', () => {
    render(<PlayerPicker organizationId="org-1" onPick={vi.fn()} excludeIds={['sam']} />);
    expect(screen.queryByRole('button', { name: /Sam Lee/ })).toBeNull();
    // PlaceholderBadge's text is "PP"; a registered player has none.
    expect(screen.getByRole('button', { name: /Pat Ko/ }).textContent).toMatch(/PP$/);
    render(<PlayerPicker organizationId="org-1" onPick={vi.fn()} />);
    expect(screen.getByRole('button', { name: /Sam Lee/ }).textContent).not.toMatch(/PP$/);
  });

  it('shows the actions it is given', () => {
    render(<PlayerPicker organizationId="org-1" onPick={vi.fn()} actions={<span>Scan player</span>} />);
    expect(screen.getByText('Scan player')).toBeTruthy();
  });

  it('pool search waits for an organization; says so when nobody is found or the search fails', () => {
    search.mockReturnValue({ data: [], isFetching: false, isError: false });
    const { rerender } = render(<PlayerPicker organizationId={null} onPick={vi.fn()} />);
    expect(search).toHaveBeenLastCalledWith(expect.anything(), false);
    expect(screen.getByText('Nobody found.')).toBeTruthy();
    search.mockReturnValue({ data: undefined, isFetching: false, isError: true });
    rerender(<PlayerPicker organizationId="org-1" onPick={vi.fn()} />);
    expect(screen.getByText("Couldn't search right now. Please try again.")).toBeTruthy();
  });
});
