/**
 * @fileoverview useTeamActions — team-side logic for the Manage Teams surface:
 * the team-editor modal state (add/edit), delete/drop (see useTeamDrop), row
 * expansion, and the default-name helper. Extracted from
 * `src/operator/TeamManagement.tsx` as part of the content decomposition.
 *
 * `confirm` is passed in (the container owns `useConfirmDialog` so it can render
 * the dialog) — the hook calls it for the delete confirmation.
 *
 * Ed's rules (2026-12-13; docs/list/2026-11-21-gated-odd-league-drop.md):
 * - Filling the BYE ("Fill" on its card: the editor turns the BYE row into a
 *   real team) keeps the schedule. Before the save, the operator ticks which
 *   past bye weeks become makeups (ByeMakeupChecklist, Ed 2026-12-14); after
 *   it, finishByeFill reopens those (the rest stand) and gives its upcoming
 *   home matches its venue (scenarios D before play, H after).
 * - ADDING a separate team to an even league before any game is played
 *   changes the number of schedule spots (8 → 10), so the schedule is cleared
 *   and the operator builds a new one (scenario B). After play (scenario F),
 *   applyLateJoin adds a BYE, records the played weeks as no win/no loss for
 *   the new team, and splits one match per remaining week to fit it in.
 * GATED with the odd-league drop: production keeps the old behavior.
 */

import { useRef, useState } from 'react';
import { logger } from '@/utils/logger';
import { toast } from 'sonner';
import { isProduction } from '@/config/environment';
import { clearSchedule } from '@/utils/scheduleGenerator';
import { fetchSeasonScheduleState, finishByeFill } from './preSeasonSchedule';
import { useTeamDrop } from './useTeamDrop';
import { useByeMakeupChoice } from './useByeMakeupChoice';
import { applyLateJoin } from './lateJoin';
import { fetchSeasonByeTeamId } from './dropTeamOddLeague';
import { useSeasonTeamNames } from './seasonTeamNames';
import { nextDefaultTeamName } from './teamNameRules';
import { useInvalidateSeasonSchedule } from '@/api/hooks/useInvalidateSeasonSchedule';
import type { TeamWithQueryDetails } from '@/types/team';
import type { ConfirmOptions } from '@/hooks/useConfirmDialog';

export interface TeamActionsOptions {
  /** The season being managed (needed to rebuild its schedule after an add). */
  seasonId?: string | null;
  /** Called after the schedule was cleared (pre-season add/remove): go rebuild it. */
  onScheduleCleared?: (seasonId: string) => void;
}

export function useTeamActions(
  teams: TeamWithQueryDetails[],
  refreshTeams: () => Promise<void> | void,
  confirm: (options: ConfirmOptions) => Promise<boolean>,
  { seasonId, onScheduleCleared }: TeamActionsOptions = {},
) {
  const [showTeamEditor, setShowTeamEditor] = useState(false);
  const [editingTeam, setEditingTeam] = useState<TeamWithQueryDetails | null>(null);
  const [expandedTeams, setExpandedTeams] = useState<Set<string>>(new Set());
  const { handleDeleteTeam } = useTeamDrop({ teams, refreshTeams, confirm, onScheduleCleared });
  const scheduleChanged = useInvalidateSeasonSchedule();
  // Every name used this season, withdrawn teams included (name checks).
  const { data: seasonTeamNames = [], refetch: refetchTeamNames } = useSeasonTeamNames(seasonId);
  // Past bye weeks the operator ticked as makeups, chosen just before a fill is saved.
  const { ask: askByeMakeups, checklist: byeMakeupChecklist } = useByeMakeupChoice();
  const makeupIds = useRef<string[]>([]);

  /** Before a BYE fill saves: pick makeups. False = operator backed out. */
  const beforeByeFill = async (teamId: string): Promise<boolean> => {
    try {
      const ids = await askByeMakeups(teamId);
      if (ids === null) return false;
      makeupIds.current = ids;
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
      return false;
    }
  };

  const openAddTeam = () => {
    void refetchTeamNames();
    setEditingTeam(null);
    setShowTeamEditor(true);
  };

  const openEditTeam = (team: TeamWithQueryDetails) => {
    void refetchTeamNames();
    setEditingTeam(team);
    setShowTeamEditor(true);
  };

  const closeTeamEditor = () => {
    setShowTeamEditor(false);
    setEditingTeam(null);
  };

  /**
   * A NEW team was added to a season whose schedule exists but hasn't started:
   * that schedule no longer fits, so clear it and send the operator to build a
   * fresh one. (Editing a team, incl. "Fill" on the BYE, keeps the schedule:
   * Fill puts a real team into the BYE's slot, which stays perfect.)
   */
  const rebuildAfterAdd = async (id: string, newTeamId: string | null) => {
    try {
      const state = await fetchSeasonScheduleState(id);
      if (!state.hasSchedule) return;
      if (state.started) {
        // Scenario F: joining an even league mid-season (with a BYE, Add Team
        // steers to filling it instead, so a BYE here means nothing to do).
        if (!newTeamId || (await fetchSeasonByeTeamId(id))) return;
        const r = await applyLateJoin(newTeamId, id);
        await scheduleChanged(id);
        await refreshTeams();
        toast.success(`Team added to the schedule for the ${r.scheduledWeeks} remaining weeks. A BYE was added for the odd count.${r.missedWeeks > 0 ? ` The ${r.missedWeeks} weeks already played count as no win and no loss for the new team.` : ''}`);
        return;
      }
      const cleared = await clearSchedule(id);
      if (!cleared.success) throw new Error(cleared.error ?? 'Failed to clear the schedule');
      await scheduleChanged(id);
      toast.success('Team added. The schedule was cleared so you can build a fresh one for the new team count.');
      onScheduleCleared?.(id);
    } catch (err) {
      logger.error('Error rebuilding schedule after adding a team', {
        error: err instanceof Error ? err.message : String(err),
      });
      toast.error(`Team added, but the schedule could not be updated: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  /**
   * The BYE was just filled in place: reset its settled bye weeks (makeups
   * the operator settles) and give its home matches its venue + tables.
   */
  const finishFill = async (teamId: string, id: string) => {
    try {
      const reset = await finishByeFill(teamId, makeupIds.current);
      makeupIds.current = [];
      await scheduleChanged(id);
      await refreshTeams();
      toast.success(reset > 0
        ? `The new team takes the BYE's place. ${reset} past bye ${reset === 1 ? 'week is' : 'weeks are'} now a makeup to play or score.`
        : "The new team takes the BYE's place. The schedule is unchanged.");
    } catch (err) {
      logger.error('Error finishing a BYE fill', { error: err instanceof Error ? err.message : String(err) });
      toast.error(`The team was saved, but its matches could not be updated: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleTeamCreateSuccess = async (newTeamId?: string) => {
    const wasAdd = editingTeam === null;
    const filledByeId = editingTeam?.status === 'bye' ? editingTeam.id : null;
    setShowTeamEditor(false);
    setEditingTeam(null);
    await refreshTeams();
    if (isProduction || !seasonId) return;
    if (filledByeId) await finishFill(filledByeId, seasonId);
    else if (wasAdd) await rebuildAfterAdd(seasonId, newTeamId ?? null);
  };

  const toggleTeamExpansion = (teamId: string) => {
    setExpandedTeams((prev) => {
      const next = new Set(prev);
      if (next.has(teamId)) next.delete(teamId);
      else next.add(teamId);
      return next;
    });
  };

  /**
   * The first "Team N" no team this season uses, withdrawn teams included
   * (they still show in old match history). Counting teams instead (count + 1)
   * collided after a drop.
   */
  const generateDefaultTeamName = (): string =>
    nextDefaultTeamName([...teams.map((t) => t.team_name), ...seasonTeamNames.map((t) => t.name)]);

  return {
    showTeamEditor,
    editingTeam,
    expandedTeams,
    openAddTeam,
    openEditTeam,
    closeTeamEditor,
    handleTeamCreateSuccess,
    /** Passed to the team editor; undefined in production (gated). */
    beforeByeFill: isProduction ? undefined : beforeByeFill,
    /** Render in the page: the past-bye-weeks checklist when open. */
    byeMakeupChecklist,
    handleDeleteTeam,
    toggleTeamExpansion,
    generateDefaultTeamName,
    /** Every team (id + name) this season, for the editor's duplicate-name check. */
    seasonTeamNames,
  };
}
