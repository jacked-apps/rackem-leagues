/**
 * @fileoverview FillByeDialog: what Add Team shows when the league has a BYE
 * (Ed 2026-12-13). A league with an odd number of teams has a BYE holding the
 * next team's spot, so a new team should FILL the BYE (same schedule) rather
 * than be added separately (which would mean a rebuilt schedule). The dialog
 * explains that and opens the BYE in the team editor.
 */

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface FillByeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Opens the BYE in the team editor. */
  onFill: () => void;
}

export function FillByeDialog({ open, onOpenChange, onFill }: FillByeDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Fill your BYE instead</DialogTitle>
          <DialogDescription>
            Your league has an odd number of teams, so the BYE holds the spot for the next one.
            Just pick a captain. The team name and players are optional: you or the new
            captain can set them later. The new team takes the BYE's place and the schedule stays the same.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" loadingText="none" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            loadingText="none"
            onClick={() => {
              onOpenChange(false);
              onFill();
            }}
          >
            Fill the BYE
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
