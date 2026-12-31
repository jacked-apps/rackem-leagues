/**
 * @fileoverview Edit Team's "Add a player" (Ed 2026-12-29): the Player
 * Picker window over the organization's Player Pool, with Scan player first
 * (gated: staging only) and "+ Placeholder" as the quieter fallback.
 */
import { PlayerPickerDialog } from '@/components/playerPicker/PlayerPickerDialog';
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
  // Scan and placeholder close the window too, the same as a search pick.
  const add = (player: PartialMember) => {
    onAdd(player);
    onOpenChange(false);
  };
  return (
    <PlayerPickerDialog open={open} onOpenChange={onOpenChange} title="Add a player"
      // Only mention scanning where Scan player is shown (gated).
      description={showPlayerCodes() ? "Search your Player Pool, or scan the player's code." : "Search your Player Pool."}
      organizationId={organizationId}
      excludeIds={excludeIds} onPick={onAdd}
      actions={<>
        {/* Gated: staging only until scanned with a real phone. */}
        {showPlayerCodes() && <ScanPlayerButton onPick={add} />}
        <NewPlaceholderButton onCreated={add} teamId={teamId} teamName={teamName} captainName={captainName} />
      </>} />
  );
}
