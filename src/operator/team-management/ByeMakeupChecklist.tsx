/**
 * @fileoverview ByeMakeupChecklist: shown when the operator saves a BYE fill
 * and the BYE already has past bye weeks (Ed 2026-12-14). One line per week
 * with an "Allow makeup" tick box, all unticked. Ticked weeks reopen as a
 * makeup (the new team plays the team that had the night off); unticked
 * weeks stand (that team keeps the win, the new team carries the loss).
 * Nothing is saved until the operator confirms.
 */

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { parseLocalDate } from '@/utils/formatters';
import type { PastByeWeek } from './pastByeWeeks';

interface ByeMakeupChecklistProps {
  weeks: PastByeWeek[];
  /** The ticked weeks' match ids. */
  onConfirm: (makeupMatchIds: string[]) => void;
  /** Back to the team editor; nothing saved. */
  onCancel: () => void;
}

const shortDate = (iso: string) =>
  parseLocalDate(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

export function ByeMakeupChecklist({ weeks, onConfirm, onCancel }: ByeMakeupChecklistProps) {
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const toggle = (id: string, on: boolean) =>
    setTicked((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Past bye weeks</DialogTitle>
          <DialogDescription>
            These teams had the night off against the BYE. Tick a week to make it a makeup the new
            team plays. Unticked weeks stand: that team keeps the win and the new team takes the loss.
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-2">
          {weeks.map((w) => (
            <li key={w.matchId} className="flex items-center justify-between gap-2 text-sm">
              <span>
                {shortDate(w.date)} · {w.opponentName} vs BYE{w.opponentWon ? ` (${w.opponentName} won)` : ''}
              </span>
              <span className="flex items-center gap-1">
                <Checkbox
                  id={`makeup-${w.matchId}`}
                  checked={ticked.has(w.matchId)}
                  onCheckedChange={(v) => toggle(w.matchId, v === true)}
                />
                <Label htmlFor={`makeup-${w.matchId}`}>Allow makeup</Label>
              </span>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <Button variant="outline" loadingText="none" onClick={onCancel}>Back</Button>
          <Button loadingText="none" onClick={() => onConfirm([...ticked])}>Save team</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
