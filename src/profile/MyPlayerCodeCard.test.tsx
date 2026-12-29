/**
 * @fileoverview "My player code" (Ed 2026-12-28/29): Show opens a fresh code
 * titled with the player; Hide closes it; leaving the page closes it too.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

const open = vi.fn();
const close = vi.fn();
vi.mock('@/api/queries/playerCode', async (orig) => ({
  ...(await orig<typeof import('@/api/queries/playerCode')>()),
  openMyPlayerCode: () => open(),
  closeMyPlayerCode: () => close(),
}));

import { MyPlayerCodeCard } from './MyPlayerCodeCard';

beforeEach(() => {
  open.mockReset().mockResolvedValue('code-1');
  close.mockReset().mockResolvedValue(undefined);
});

describe('MyPlayerCodeCard', () => {
  it('Show opens a code titled with the player; Hide closes it', async () => {
    render(<MyPlayerCodeCard playerName="Sam Lee" />);
    expect(screen.queryByText('Player: Sam Lee')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Show my player code' }));
    expect(await screen.findByText('Player: Sam Lee')).toBeTruthy();
    expect(open).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Hide my code' }));
    expect(close).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Player: Sam Lee')).toBeNull();
  });

  it('leaving the page closes an open code (and only an open one)', async () => {
    const { unmount } = render(<MyPlayerCodeCard playerName="Sam Lee" />);
    fireEvent.click(screen.getByRole('button', { name: 'Show my player code' }));
    await screen.findByText('Player: Sam Lee');
    unmount();
    expect(close).toHaveBeenCalledTimes(1);

    close.mockClear();
    render(<MyPlayerCodeCard playerName="Sam Lee" />).unmount();
    expect(close).not.toHaveBeenCalled();
  });

  it("says so when the code can't open", async () => {
    open.mockRejectedValue(new Error('offline'));
    render(<MyPlayerCodeCard playerName="Sam Lee" />);
    fireEvent.click(screen.getByRole('button', { name: 'Show my player code' }));
    expect(await screen.findByRole('alert')).toBeTruthy();
  });
});
