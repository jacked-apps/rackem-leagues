/**
 * @fileoverview "+ Placeholder" (Ed 2026-12-29): explains first that
 * registering is better; only "Add a placeholder anyway" opens the form, and
 * the new placeholder is handed back.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

vi.mock('@/components/CreatePlaceholderModal', () => ({
  CreatePlaceholderModal: (p: { open: boolean; onCreated: (m: object) => void }) => (p.open
    ? <button onClick={() => p.onCreated({ id: 'ph', first_name: 'Pat', last_name: 'Ko', system_player_number: 9 })}>save placeholder</button>
    : null),
}));

import { NewPlaceholderButton } from './NewPlaceholderButton';

describe('NewPlaceholderButton', () => {
  it('explains first; Back goes back without a form', () => {
    render(<NewPlaceholderButton onCreated={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: '+ Placeholder' }));
    expect(screen.getByText(/have them register before you add them/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.queryByRole('button', { name: 'save placeholder' })).toBeNull();
  });

  it('"anyway" opens the form; the new placeholder is handed back as a placeholder', () => {
    const onCreated = vi.fn();
    render(<NewPlaceholderButton onCreated={onCreated} />);
    fireEvent.click(screen.getByRole('button', { name: '+ Placeholder' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add a placeholder anyway' }));
    fireEvent.click(screen.getByRole('button', { name: 'save placeholder' }));
    expect(onCreated).toHaveBeenCalledWith(expect.objectContaining({ id: 'ph', user_id: null }));
  });
});
