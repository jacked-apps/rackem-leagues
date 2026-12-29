/**
 * @fileoverview "My player code" (Ed 2026-12-29): the QR shows as soon as the
 * profile opens, titled with the player; leaving the page closes it; a
 * failure says so and offers Try again.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { StrictMode } from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';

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
  it('shows the code straight away, titled with the player', async () => {
    const { container } = render(<MyPlayerCodeCard playerName="Sam Lee" />);
    expect(await screen.findByText('Player: Sam Lee')).toBeTruthy();
    expect(open).toHaveBeenCalledTimes(1);
    expect(container.querySelector('svg path')).not.toBeNull();
  });

  it('leaving the page closes the code', async () => {
    const { unmount } = render(<MyPlayerCodeCard playerName="Sam Lee" />);
    await screen.findByText('Player: Sam Lee');
    unmount();
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("says so when the code can't open, and Try again opens it", async () => {
    open.mockRejectedValueOnce(new Error('offline'));
    render(<MyPlayerCodeCard playerName="Sam Lee" />);
    expect(await screen.findByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Player: Sam Lee')).toBeTruthy();
  });
});

describe('MyPlayerCodeCard: only the newest code shows', () => {
  it('a slower, older reply never replaces the newer code', async () => {
    let first: (v: string) => void = () => {};
    open.mockReset()
      .mockImplementationOnce(() => new Promise<string>((r) => { first = r; }))
      .mockResolvedValueOnce('code-new');
    // StrictMode opens the page twice in development, like the real app.
    const { container } = render(<StrictMode><MyPlayerCodeCard playerName="Sam Lee" /></StrictMode>);
    await screen.findByText('Player: Sam Lee');
    expect(open).toHaveBeenCalledTimes(2);
    const shown = container.innerHTML;
    await act(async () => { first('code-old'); });
    expect(container.innerHTML).toBe(shown);
  });
});
