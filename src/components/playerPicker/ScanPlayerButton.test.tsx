/**
 * @fileoverview "Scan player" (Ed 2026-12-29): the scanner only takes player
 * codes; an open code hands back that player; a closed one, or a
 * placeholder's claim code, says why and hands back nobody.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import type { ReadCode } from '@/components/scan/readCode';

const scannerProps = vi.fn();
vi.mock('@/components/scan/Scanner', () => ({
  Scanner: (p: { open: boolean; accept: string[]; onCode: (c: ReadCode) => void }) => { scannerProps(p); return null; },
}));
const resolve = vi.fn();
vi.mock('@/api/queries/playerCode', () => ({ resolvePlayerCode: (...a: unknown[]) => resolve(...a) }));
const toastError = vi.fn();
vi.mock('@/lib/toast', () => ({ toast: { error: (m: string) => toastError(m) } }));

import { ScanPlayerButton } from './ScanPlayerButton';

const sam = { id: 'sam', first_name: 'Sam', last_name: 'Lee', system_player_number: 2, bca_member_number: null, user_id: 'u' };
const scan = (code: ReadCode) => scannerProps.mock.calls.at(-1)![0].onCode(code);

beforeEach(() => { scannerProps.mockClear(); resolve.mockReset(); toastError.mockReset(); });

describe('ScanPlayerButton', () => {
  it('opens a scanner that takes player codes only; an open code hands back the player', async () => {
    const onPick = vi.fn();
    render(<ScanPlayerButton onPick={onPick} />);
    fireEvent.click(screen.getByRole('button', { name: /Scan player/ }));
    expect(scannerProps.mock.calls.at(-1)![0]).toMatchObject({ open: true, accept: ['player'] });
    resolve.mockResolvedValue(sam);
    scan({ kind: 'player', key: 'c1', path: '/player-code/c1' });
    await waitFor(() => expect(onPick).toHaveBeenCalledWith(sam));
    expect(resolve).toHaveBeenCalledWith('c1');
  });

  it("a closed code says to show it again; nobody's picked", async () => {
    const onPick = vi.fn();
    render(<ScanPlayerButton onPick={onPick} />);
    resolve.mockResolvedValue(null);
    scan({ kind: 'player', key: 'c1', path: '/player-code/c1' });
    await waitFor(() => expect(toastError).toHaveBeenCalledWith("That code isn't open anymore. Ask them to show My player code again."));
    expect(onPick).not.toHaveBeenCalled();
  });

  it("a placeholder's claim code is refused without looking it up", async () => {
    const onPick = vi.fn();
    render(<ScanPlayerButton onPick={onPick} />);
    scan({ kind: 'player', key: 'k1', path: '/claim-player?claim=m&token=k1' });
    await waitFor(() => expect(toastError).toHaveBeenCalledWith(
      "That's a placeholder's claim code. Give it to the player so they can claim their spot."));
    expect(resolve).not.toHaveBeenCalled();
    expect(onPick).not.toHaveBeenCalled();
  });
});
