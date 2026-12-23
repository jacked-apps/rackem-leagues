/**
 * @fileoverview "Put on a team" (onboarding 2.6): the operator picks one of
 * the organization's teams, each showing how full it is in words, and adds
 * the person. A refusal is explained in plain words; success closes the
 * window and says who is on which team.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderWithProviders, screen, userEvent } from '@/test/utils';

const mutate = vi.fn();
const toastSuccess = vi.fn();
const toastError = vi.fn();
vi.mock('@/lib/toast', () => ({ toast: { success: (m: string) => toastSuccess(m), error: (m: string) => toastError(m) } }));
vi.mock('@/api/hooks/usePlayerPool', () => ({
  useOrgTeamsForPlacement: () => ({
    data: [
      { team_id: 't1', team_name: 'Pocket Pounderz', league_name: 'Tuesday 8-Ball', player_count: 6, roster_size: 8 },
      { team_id: 't2', team_name: 'Rack Attack', league_name: 'Tuesday 8-Ball', player_count: 8, roster_size: 8 },
    ],
    isLoading: false,
  }),
  useAddPoolMemberToTeam: () => ({ mutate, isPending: false }),
}));

import { PutOnTeamDialog } from './PutOnTeamDialog';

const onClose = vi.fn();
const render = () =>
  renderWithProviders(<PutOnTeamDialog organizationId="o1" member={{ id: 'm1', name: 'Pat Lee' }} onClose={onClose} />);

/** Pick a team in the window. */
async function pick(user: ReturnType<typeof userEvent.setup>, name: RegExp) {
  await user.click(screen.getByRole('combobox', { name: 'Team' }));
  await user.click(screen.getByRole('option', { name }));
}

beforeEach(() => vi.clearAllMocks());

describe('PutOnTeamDialog', () => {
  it('each team says how full it is, in words', async () => {
    const user = userEvent.setup();
    render();
    await user.click(screen.getByRole('combobox', { name: 'Team' }));
    expect(screen.getByRole('option', { name: 'Pocket Pounderz · Tuesday 8-Ball (6 of 8 players)' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Rack Attack · Tuesday 8-Ball (8 of 8 players)' })).toBeInTheDocument();
  });

  it('adds the person to the picked team, then says so and closes', async () => {
    const user = userEvent.setup();
    mutate.mockImplementation((_v, o) => o.onSuccess({ ok: true, reason: 'added' }));
    render();
    expect(screen.getByRole('button', { name: /Add to team/ })).toBeDisabled();
    await pick(user, /Pocket Pounderz/);
    await user.click(screen.getByRole('button', { name: 'Add to Pocket Pounderz' }));
    expect(mutate).toHaveBeenCalledWith({ teamId: 't1', memberId: 'm1' }, expect.anything());
    expect(toastSuccess).toHaveBeenCalledWith('Pat Lee is on Pocket Pounderz.');
    expect(onClose).toHaveBeenCalled();
  });

  it('a refusal is explained and the window stays open', async () => {
    const user = userEvent.setup();
    mutate.mockImplementation((_v, o) => o.onSuccess({ ok: false, reason: 'already_on_team' }));
    render();
    await pick(user, /Rack Attack/);
    await user.click(screen.getByRole('button', { name: 'Add to Rack Attack' }));
    expect(toastError).toHaveBeenCalledWith('They are already on that team.');
    expect(onClose).not.toHaveBeenCalled();
  });
});
