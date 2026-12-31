/**
 * @fileoverview "Add {name} to your team?" (Ed 2026-12-31). After a scan or a
 * search pick, the captain confirms; on an existing team that saves straight
 * away (Edit Team stays open), so an add can't be lost by forgetting Save
 * Changes, and nobody is added by a mis-scan without a look first.
 */
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';

interface ConfirmAddPlayerDialogProps {
  /** The player waiting to be confirmed, or null when nothing is. */
  playerName: string | null;
  /** True when Confirm saves right away (an existing team). */
  savesNow: boolean;
  saving: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Confirm / Cancel for one player. */
export function ConfirmAddPlayerDialog({ playerName, savesNow, saving, onConfirm, onCancel }: ConfirmAddPlayerDialogProps) {
  return (
    <AlertDialog open={playerName !== null} onOpenChange={(o) => !o && !saving && onCancel()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Add {playerName} to your team?</AlertDialogTitle>
          <AlertDialogDescription>
            {savesNow
              ? 'This saves the team now, along with any other changes on this screen.'
              : "They'll be added when you create the team."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="grid grid-cols-2 gap-2">
          <AlertDialogCancel className="mt-0 w-full" disabled={saving}>Cancel</AlertDialogCancel>
          <Button className="w-full" onClick={onConfirm} isLoading={saving} loadingText="Saving...">Confirm</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
