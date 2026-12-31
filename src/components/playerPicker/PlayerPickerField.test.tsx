/**
 * @fileoverview The pick-a-player field (Ed 2026-12-31): shows "Search for a
 * player..." until someone's chosen; tapping opens the picker window with the
 * chips asked for; a pick is handed back; the X clears.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

const search = vi.fn();
vi.mock('@/api/hooks/usePlayerSearch', () => ({ usePlayerSearch: (...a: unknown[]) => search(...a) }));

import { PlayerPickerField } from './PlayerPickerField';

const sam = { id: 'sam', first_name: 'Sam', last_name: 'Lee', system_player_number: 2, bca_member_number: null, user_id: 'u' };
search.mockReturnValue({ data: [sam], isFetching: false, isError: false });

const field = (over: Partial<Parameters<typeof PlayerPickerField>[0]> = {}) => (
  <PlayerPickerField label="Select Player" selectedName={null} onPick={vi.fn()} organizationId="org-1"
    scopes={['pool', 'all']} title="Find a player" description="Search your pool." {...over} />
);

describe('PlayerPickerField', () => {
  it('nobody chosen: says so; tapping opens the window with both chips', () => {
    render(field());
    fireEvent.click(screen.getByRole('button', { name: 'Select Player' }));
    expect(screen.getByRole('dialog', { name: 'Find a player' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Player Pool' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'All players' })).toBeTruthy();
  });

  it('a pick is handed back and the window closes', () => {
    const onPick = vi.fn();
    render(field({ onPick }));
    fireEvent.click(screen.getByRole('button', { name: 'Select Player' }));
    fireEvent.click(screen.getByRole('button', { name: /Sam Lee/ }));
    expect(onPick).toHaveBeenCalledWith(sam);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows who is chosen; the X clears', () => {
    const onClear = vi.fn();
    render(field({ selectedName: 'Sam Lee', onClear }));
    expect(screen.getByRole('button', { name: 'Select Player: Sam Lee. Change' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onClear).toHaveBeenCalled();
  });
});
