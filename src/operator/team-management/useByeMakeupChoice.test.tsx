/**
 * @fileoverview The past-bye-weeks choice before a BYE fill (Ed 2026-12-14):
 * no past weeks → no popup; otherwise every week starts unticked (it stands),
 * ticked weeks come back as makeups, and Back cancels the save.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act, renderHook } from '@testing-library/react';

const fetchWeeks = vi.fn();
vi.mock('./pastByeWeeks', () => ({ fetchPastByeWeeks: (...a: unknown[]) => fetchWeeks(...a) }));

import { useByeMakeupChoice } from './useByeMakeupChoice';

const weeks = [
  { matchId: 'm1', date: '2026-11-22', opponentName: 'Team 7', opponentWon: true },
  { matchId: 'm2', date: '2026-11-29', opponentName: 'Team 2', opponentWon: true },
];

/** A page that uses the hook and shows its checklist; returns the pending answer. */
async function open() {
  let ask!: (id: string) => Promise<string[] | null>;
  function Page() {
    const choice = useByeMakeupChoice();
    ask = choice.ask;
    return <>{choice.checklist}</>;
  }
  render(<Page />);
  let answer!: Promise<string[] | null>;
  await act(async () => { answer = ask('bye'); });
  return { answer }; // wrapped: awaiting open() must not wait for the answer
}

beforeEach(() => vi.clearAllMocks());

describe('useByeMakeupChoice', () => {
  it('no past bye weeks → answers [] with no popup', async () => {
    fetchWeeks.mockResolvedValue([]);
    const { result } = renderHook(() => useByeMakeupChoice());
    await expect(result.current.ask('bye')).resolves.toEqual([]);
    expect(result.current.checklist).toBeNull();
  });

  it('lists each week, unticked; saving with none ticked lets every week stand', async () => {
    fetchWeeks.mockResolvedValue(weeks);
    const { answer } = await open();
    expect(screen.getByText(/Team 7 vs BYE \(Team 7 won\)/)).toBeInTheDocument();
    expect(screen.getAllByRole('checkbox').every((c) => c.getAttribute('aria-checked') === 'false')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /save team/i }));
    await expect(answer).resolves.toEqual([]);
  });

  it('ticked weeks come back as makeups', async () => {
    fetchWeeks.mockResolvedValue(weeks);
    const { answer } = await open();
    fireEvent.click(screen.getAllByRole('checkbox')[1]);
    fireEvent.click(screen.getByRole('button', { name: /save team/i }));
    await expect(answer).resolves.toEqual(['m2']);
  });

  it('Back answers null (the editor does not save)', async () => {
    fetchWeeks.mockResolvedValue(weeks);
    const { answer } = await open();
    fireEvent.click(screen.getByRole('button', { name: /back/i }));
    await expect(answer).resolves.toBeNull();
  });
});
