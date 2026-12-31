/**
 * @fileoverview The picker window (Ed 2026-12-29/31): Cancel at the bottom
 * closes it without a pick; a pick is handed back and closes it.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

const search = vi.fn();
vi.mock('@/api/hooks/usePlayerSearch', () => ({ usePlayerSearch: (...a: unknown[]) => search(...a) }));

import { PlayerPickerDialog } from './PlayerPickerDialog';

const sam = { id: 'sam', first_name: 'Sam', last_name: 'Lee', system_player_number: 2, bca_member_number: null, user_id: 'u' };
search.mockReturnValue({ data: [sam], isFetching: false, isError: false });

const dialog = (onPick = vi.fn(), onOpenChange = vi.fn()) => (
  <PlayerPickerDialog open onOpenChange={onOpenChange} title="Find" description="d" organizationId="org-1" onPick={onPick} />
);

describe('PlayerPickerDialog', () => {
  it('Cancel closes without a pick', () => {
    const onPick = vi.fn();
    const onOpenChange = vi.fn();
    render(dialog(onPick, onOpenChange));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onPick).not.toHaveBeenCalled();
  });

  it('a pick is handed back and closes', () => {
    const onPick = vi.fn();
    const onOpenChange = vi.fn();
    render(dialog(onPick, onOpenChange));
    fireEvent.click(screen.getByRole('button', { name: /Sam Lee/ }));
    expect(onPick).toHaveBeenCalledWith(sam);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
