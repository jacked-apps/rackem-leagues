/**
 * @fileoverview Edit Team's "Add a player" (Ed 2026-12-29): the Player
 * Picker over the organization's Player Pool, with Scan player first and
 * "+ Placeholder" as the quieter fallback. Full screen on phones.
 */
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { PlayerPicker } from '@/components/playerPicker/PlayerPicker';
import { ScanPlayerButton } from '@/components/playerPicker/ScanPlayerButton';
import { NewPlaceholderButton } from '@/components/playerPicker/NewPlaceholderButton';
import { showPlayerCodes } from '@/components/playerPicker/playerCodeGate';
import type { PartialMember } from '@/types/member';

interface AddRosterPlayerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The organization whose pool is searched. */
  organizationId: string | null;
  /** People who can't be added (on the roster, captain, on another team). */
  excludeIds: string[];
  /** Called with the chosen player; the dialog then closes. */
  onAdd: (player: PartialMember) => void;
  teamId?: string;
  teamName?: string;
  captainName?: string;
}

/** Find, scan or (if you must) make a placeholder, then add. */
export function AddRosterPlayerDialog({
  open, onOpenChange, organizationId, excludeIds, onAdd, teamId, teamName, captainName,
}: AddRosterPlayerDialogProps) {
  const add = (player: PartialMember) => {
    onAdd(player);
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-sm:h-[100dvh] max-sm:max-w-none max-sm:rounded-none sm:max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add a player</DialogTitle>
          <DialogDescription>Search your Player Pool, or scan the player's code.</DialogDescription>
        </DialogHeader>
        <PlayerPicker organizationId={organizationId} excludeIds={excludeIds} onPick={add}
          actions={<>
            {/* Gated: staging only until scanned with a real phone. */}
            {showPlayerCodes() && <ScanPlayerButton onPick={add} />}
            <NewPlaceholderButton onCreated={add} teamId={teamId} teamName={teamName} captainName={captainName} />
          </>} />
        {/* Ed 2026-12-29: the corner X is easy to miss on a phone, so a plain
            Cancel sits at the bottom too. */}
        <DialogFooter>
          <Button variant="outline" loadingText="none" onClick={() => onOpenChange(false)}>Cancel</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
