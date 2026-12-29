/**
 * @fileoverview The in-app scanner (Ed 2026-12-27): a team code opens that
 * team's page in the app; a stranger's code says so and keeps scanning; a
 * blocked camera says what to do.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderWithProviders, screen, waitFor, act } from '@/test/utils';

let onDecode: ((r: { data: string }) => void) | null = null;
const start = vi.fn();
const stop = vi.fn();
vi.mock('./loadQrScanner', () => ({
  loadQrScanner: async () => class {
    constructor(_v: unknown, cb: (r: { data: string }) => void) { onDecode = cb; }
    start = start;
    stop = stop;
    destroy = vi.fn();
  },
}));

import { ScanCodeDialog } from './ScanCodeDialog';

describe('ScanCodeDialog', () => {
  beforeEach(() => {
    onDecode = null;
    start.mockReset().mockResolvedValue(undefined);
    stop.mockReset();
  });

  it("a team's code opens that team's join page and closes the scanner", async () => {
    const onOpenChange = vi.fn();
    renderWithProviders(<ScanCodeDialog open onOpenChange={onOpenChange} />, { initialRoute: '/my-teams' });
    await waitFor(() => expect(onDecode).not.toBeNull());
    act(() => onDecode!({ data: `${window.location.origin}/join/team-token` }));
    expect(window.location.pathname).toBe('/join/team-token');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("someone else's code says so and keeps scanning", async () => {
    const onOpenChange = vi.fn();
    renderWithProviders(<ScanCodeDialog open onOpenChange={onOpenChange} />, { initialRoute: '/my-teams' });
    await waitFor(() => expect(onDecode).not.toBeNull());
    act(() => onDecode!({ data: 'https://evil.example/join/x' }));
    expect(await screen.findByText(/isn't a Rack'em Leagues code/)).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(stop).not.toHaveBeenCalled();
  });

  // Ed 2026-12-29: a player's code is for captains, and the scanner says so.
  it("a player's code isn't opened: it says a captain scans it, and keeps scanning", async () => {
    const onOpenChange = vi.fn();
    renderWithProviders(<ScanCodeDialog open onOpenChange={onOpenChange} />, { initialRoute: '/my-teams' });
    await waitFor(() => expect(onDecode).not.toBeNull());
    act(() => onDecode!({ data: `${window.location.origin}/player-code/abc` }));
    expect(await screen.findByText("That's a player code. A captain scans it from Edit Team.")).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(window.location.pathname).not.toBe('/player-code/abc');
  });

  it('a code from the other copy of the site (live vs staging) opens there', async () => {
    const assign = vi.spyOn(window.location, 'assign').mockImplementation(() => {});
    renderWithProviders(<ScanCodeDialog open onOpenChange={vi.fn()} />, { initialRoute: '/my-teams' });
    await waitFor(() => expect(onDecode).not.toBeNull());
    act(() => onDecode!({ data: 'https://rackemleagues.com/join/live-token' }));
    expect(assign).toHaveBeenCalledWith('https://rackemleagues.com/join/live-token');
    expect(window.location.pathname).not.toBe('/join/live-token');
    assign.mockRestore();
  });

  it('a blocked camera says how to fix it', async () => {
    start.mockRejectedValue(Object.assign(new Error('denied'), { name: 'NotAllowedError' }));
    renderWithProviders(<ScanCodeDialog open onOpenChange={vi.fn()} />, { initialRoute: '/my-teams' });
    expect(await screen.findByText(/camera is blocked for this site/)).toBeInTheDocument();
  });
});
