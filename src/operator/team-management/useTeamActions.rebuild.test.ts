/* eslint-disable @typescript-eslint/no-explicit-any -- test fixtures use minimal `as any` shapes */
/**
 * @fileoverview useTeamActions: ADDING a team before any game is played clears
 * the schedule and sends the operator to rebuild it (Ed 2026-11-21). Filling
 * the BYE keeps the schedule and finishes the fill (finishByeFill: past bye
 * weeks back to unplayed, venue + tables; Ed 2026-12-13, scenarios D + H).
 * A normal edit and adding once play has begun leave the schedule alone.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const scheduleState = vi.fn();
vi.mock('./seasonTeamNames', () => ({ useSeasonTeamNames: () => ({ data: [], refetch: vi.fn() }) }));
vi.mock('./preSeasonSchedule', () => ({
  fetchSeasonScheduleState: (...a: unknown[]) => scheduleState(...a),
  removeTeamAndClearSchedule: vi.fn(),
  finishByeFill: (...a: unknown[]) => finishFill(...a),
}));
const finishFill = vi.fn().mockResolvedValue(2);
const clear = vi.fn().mockResolvedValue({ success: true, matchesDeleted: 64 });
vi.mock('@/utils/scheduleGenerator', () => ({ clearSchedule: (...a: unknown[]) => clear(...a) }));
vi.mock('./useTeamDrop', () => ({ useTeamDrop: () => ({ handleDeleteTeam: vi.fn() }) }));
const lateJoin = vi.fn().mockResolvedValue({ missedWeeks: 4, scheduledWeeks: 12 });
vi.mock('./lateJoin', () => ({ applyLateJoin: (...a: unknown[]) => lateJoin(...a) }));
const byeLookup = vi.fn().mockResolvedValue(null);
vi.mock('./dropTeamOddLeague', () => ({ fetchSeasonByeTeamId: (...a: unknown[]) => byeLookup(...a) }));
const askMakeups = vi.fn();
vi.mock('./useByeMakeupChoice', () => ({ useByeMakeupChoice: () => ({ ask: (...a: unknown[]) => askMakeups(...a), checklist: null }) }));
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
const scheduleChanged = vi.fn().mockResolvedValue(undefined);
vi.mock('@/api/hooks/useInvalidateSeasonSchedule', () => ({ useInvalidateSeasonSchedule: () => scheduleChanged }));

import { useTeamActions } from './useTeamActions';

const onScheduleCleared = vi.fn();
const setup = () => renderHook(() =>
  useTeamActions([], vi.fn(), vi.fn(), { seasonId: 's1', onScheduleCleared }));

describe('useTeamActions: schedule after adding a team', () => {
  beforeEach(() => vi.clearAllMocks());

  it('adding before any game is played → schedule cleared, go rebuild', async () => {
    scheduleState.mockResolvedValue({ hasSchedule: true, started: false });
    const { result } = setup();
    act(() => result.current.openAddTeam());
    await act(() => result.current.handleTeamCreateSuccess());
    expect(clear).toHaveBeenCalledWith('s1');
    expect(scheduleChanged).toHaveBeenCalledWith('s1');
    expect(onScheduleCleared).toHaveBeenCalledWith('s1');
  });

  it('adding once play has begun (even league) → the new team joins the schedule, nothing cleared', async () => {
    scheduleState.mockResolvedValue({ hasSchedule: true, started: true });
    byeLookup.mockResolvedValue(null);
    const { result } = setup();
    act(() => result.current.openAddTeam());
    await act(() => result.current.handleTeamCreateSuccess('new-1'));
    expect(lateJoin).toHaveBeenCalledWith('new-1', 's1');
    expect(scheduleChanged).toHaveBeenCalledWith('s1');
    expect(clear).not.toHaveBeenCalled();
    expect(onScheduleCleared).not.toHaveBeenCalled();
  });

  it('adding once play has begun with a BYE already there → schedule left alone', async () => {
    scheduleState.mockResolvedValue({ hasSchedule: true, started: true });
    byeLookup.mockResolvedValue('bye-1');
    const { result } = setup();
    act(() => result.current.openAddTeam());
    await act(() => result.current.handleTeamCreateSuccess('new-1'));
    expect(lateJoin).not.toHaveBeenCalled();
    expect(clear).not.toHaveBeenCalled();
  });

  it('Fill on the BYE → schedule kept, the fill is finished for that team', async () => {
    scheduleState.mockResolvedValue({ hasSchedule: true, started: true });
    const { result } = setup();
    act(() => result.current.openEditTeam({ id: 'bye', team_name: 'BYE', status: 'bye' } as any));
    await act(() => result.current.handleTeamCreateSuccess());
    expect(finishFill).toHaveBeenCalledWith('bye', []); // no weeks picked
    expect(scheduleChanged).toHaveBeenCalledWith('s1');
    expect(clear).not.toHaveBeenCalled();
    expect(onScheduleCleared).not.toHaveBeenCalled();
  });

  it('Fill mid-season → only the past bye weeks the operator ticked become makeups', async () => {
    askMakeups.mockResolvedValue(['m1', 'm3']);
    const { result } = setup();
    act(() => result.current.openEditTeam({ id: 'bye', team_name: 'BYE', status: 'bye' } as any));
    let go = false;
    await act(async () => { go = await result.current.beforeByeFill!('bye'); });
    expect(go).toBe(true);
    expect(askMakeups).toHaveBeenCalledWith('bye');
    await act(() => result.current.handleTeamCreateSuccess());
    expect(finishFill).toHaveBeenCalledWith('bye', ['m1', 'm3']);
  });

  it('backing out of the past-bye-weeks list stops the save', async () => {
    askMakeups.mockResolvedValue(null);
    const { result } = setup();
    let go = true;
    await act(async () => { go = await result.current.beforeByeFill!('bye'); });
    expect(go).toBe(false);
  });

  it('editing a normal team → schedule kept, nothing else runs', async () => {
    scheduleState.mockResolvedValue({ hasSchedule: true, started: false });
    const { result } = setup();
    act(() => result.current.openEditTeam({ id: 't9', team_name: 'Sharks', status: 'active' } as any));
    await act(() => result.current.handleTeamCreateSuccess());
    expect(clear).not.toHaveBeenCalled();
    expect(finishFill).not.toHaveBeenCalled();
  });
});
