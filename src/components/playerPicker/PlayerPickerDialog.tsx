/**
 * @fileoverview The Player Picker in a window (Ed 2026-12-29/31): title, the
 * picker, and a Cancel at the bottom (the corner X is easy to miss on a
 * phone). Full screen on phones. A pick is handed back and closes it.
 * Used by Edit Team's "Add a player" and by PlayerPickerField.
 */
import type { ReactNode } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { PlayerScope } from '@/api/queries/playerSearch';
import type { PartialMember } from '@/types/member';
import { PlayerPicker } from './PlayerPicker';

interface PlayerPickerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  /** The organization whose pool is searched. */
  organizationId: string | null;
  /** Called with the chosen player; the window then closes. */
  onPick: (player: PartialMember) => void;
  /** Where to search; more than one shows chips. */
  scopes?: PlayerScope[];
  excludeIds?: string[];
  /** Buttons above the search (e.g. Scan player, + Placeholder). */
  actions?: ReactNode;
}

/** Find a player in a window. */
export function PlayerPickerDialog({
  open, onOpenChange, title, description, organizationId, onPick, scopes, excludeIds, actions,
}: PlayerPickerDialogProps) {
  const pick = (player: PartialMember) => {
    onPick(player);
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-sm:h-[100dvh] max-sm:max-w-none max-sm:rounded-none sm:max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <PlayerPicker organizationId={organizationId} onPick={pick} scopes={scopes} excludeIds={excludeIds}
          actions={actions} />
        <DialogFooter>
          <Button variant="outline" loadingText="none" onClick={() => onOpenChange(false)}>Cancel</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
