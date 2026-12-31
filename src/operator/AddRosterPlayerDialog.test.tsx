/**
 * @fileoverview Edit Team's "Add a player" window (Ed 2026-12-29): the
 * picker searches the organization's pool with no chips, Scan player and
 * + Placeholder sit above it, and a pick is handed back and closes it.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

const search = vi.fn();
vi.mock('@/api/hooks/usePlayerSearch', () => ({ usePlayerSearch: (...a: unknown[]) => search(...a) }));
vi.mock('@/components/playerPicker/ScanPlayerButton', () => ({ ScanPlayerButton: () => <button>Scan player</button> }));
vi.mock('@/components/playerPicker/NewPlaceholderButton', () => ({ NewPlaceholderButton: () => <button>+ Placeholder</button> }));

import { AddRosterPlayerDialog } from './AddRosterPlayerDialog';

const sam = { id: 'sam', first_name: 'Sam', last_name: 'Lee', system_player_number: 2, bca_member_number: null, user_id: 'u' };

describe('AddRosterPlayerDialog', () => {
  it('pool search for the organization, both actions, no chips; a pick is handed back and closes', () => {
    search.mockReturnValue({ data: [sam], isFetching: false, isError: false });
    const onAdd = vi.fn();
    const onOpenChange = vi.fn();
    render(<AddRosterPlayerDialog open onOpenChange={onOpenChange} organizationId="org-1" excludeIds={[]} onAdd={onAdd} />);
    expect(search).toHaveBeenLastCalledWith({ query: '', scope: 'pool', organizationId: 'org-1' }, true);
    expect(screen.getByRole('button', { name: 'Scan player' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '+ Placeholder' })).toBeTruthy();
    expect(screen.queryByRole('group', { name: 'Search in' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Sam Lee/ }));
    expect(onAdd).toHaveBeenCalledWith(sam);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe('AddRosterPlayerDialog: Cancel', () => {
  it('a Cancel button at the bottom closes without adding anyone', () => {
    search.mockReturnValue({ data: [], isFetching: false, isError: false });
    const onAdd = vi.fn();
    const onOpenChange = vi.fn();
    render(<AddRosterPlayerDialog open onOpenChange={onOpenChange} organizationId="org-1" excludeIds={[]} onAdd={onAdd} />);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onAdd).not.toHaveBeenCalled();
  });
});

describe('AddRosterPlayerDialog: player codes gated in production', () => {
  it('no Scan player in production; + Placeholder stays', async () => {
    vi.resetModules();
    vi.doMock('@/config/environment', async (orig) => ({ ...(await orig<object>()), isProduction: true }));
    const { AddRosterPlayerDialog: Gated } = await import('./AddRosterPlayerDialog');
    search.mockReturnValue({ data: [], isFetching: false, isError: false });
    render(<Gated open onOpenChange={vi.fn()} organizationId="org-1" excludeIds={[]} onAdd={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Scan player' })).toBeNull();
    expect(screen.getByText('Search your Player Pool.')).toBeTruthy();
    expect(screen.getByRole('button', { name: '+ Placeholder' })).toBeTruthy();
    vi.doUnmock('@/config/environment');
  });
});
