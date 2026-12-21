/**
 * @fileoverview useByeMakeupChoice: asks the operator, before a BYE fill is
 * saved, which past bye weeks to reopen as makeups (Ed 2026-12-14).
 *
 * `ask(byeTeamId)` resolves to the ticked match ids, `[]` when the BYE has
 * no past weeks (no popup), or `null` when the operator backs out (the editor
 * then doesn't save). Render `checklist` somewhere in the page.
 */

import { useState, type ReactNode } from 'react';
import { ByeMakeupChecklist } from './ByeMakeupChecklist';
import { fetchPastByeWeeks, type PastByeWeek } from './pastByeWeeks';

interface Pending {
  weeks: PastByeWeek[];
  resolve: (ids: string[] | null) => void;
}

export function useByeMakeupChoice(): {
  ask: (byeTeamId: string) => Promise<string[] | null>;
  checklist: ReactNode;
} {
  const [pending, setPending] = useState<Pending | null>(null);

  const ask = async (byeTeamId: string) => {
    const weeks = await fetchPastByeWeeks(byeTeamId);
    if (weeks.length === 0) return [];
    return new Promise<string[] | null>((resolve) => setPending({ weeks, resolve }));
  };

  const finish = (ids: string[] | null) => {
    pending?.resolve(ids);
    setPending(null);
  };

  const checklist = pending ? (
    <ByeMakeupChecklist weeks={pending.weeks} onConfirm={finish} onCancel={() => finish(null)} />
  ) : null;

  return { ask, checklist };
}
