/**
 * @fileoverview "Leave {organization}" on an organization's page (Ed
 * 2026-12-28). Being in its Player Pool is what lets you play there, so
 * leaving takes you off its current teams (past seasons stay yours). The
 * confirm names those teams first.
 *
 * A captain can't leave: only the league operator assigns captains, so the
 * captain is told to talk to them instead (no button). Captainless teams are
 * a known gap (docs/list/2026-12-28-captainless-teams.md).
 */
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import type { PoolCurrentTeam } from './types';
import { showLeaveOption } from './leaveGate';

interface LeavePoolButtonProps {
  ownerName: string;
  /** The player's teams there in seasons that haven't finished. */
  currentTeams: PoolCurrentTeam[];
  leaving: boolean;
  onLeave: () => void;
}

/** Leave the organization, after a confirm that names the teams. */
export function LeavePoolButton({ ownerName, currentTeams, leaving, onLeave }: LeavePoolButtonProps) {
  const [confirming, setConfirming] = useState(false);
  // Gated: production hides leaving while on a team (see leaveGate.ts).
  if (!showLeaveOption(currentTeams)) return null;
  const captainOf = currentTeams.filter((t) => t.is_captain).map((t) => t.team_name);

  if (captainOf.length > 0) {
    return (
      <p className="text-sm text-muted-foreground">
        You're the captain of {captainOf.join(', ')}, so you can't leave {ownerName} here. Only your
        league operator can change captains. Talk to them first.
      </p>
    );
  }

  const teams = currentTeams.map((t) => t.team_name);
  return (
    <>
      <Button variant="ghost" loadingText="none" onClick={() => setConfirming(true)}>
        Leave {ownerName}
      </Button>
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Leave {ownerName}?</AlertDialogTitle>
            <AlertDialogDescription>
              {teams.length > 0
                ? `You'll be taken off ${teams.join(', ')}. Your past games and stats stay yours. `
                : ''}
              You'll leave the {ownerName} Player Pool. To play here again, you'll need to rejoin it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Stay</AlertDialogCancel>
            <Button variant="destructive" isLoading={leaving} loadingText="Leaving…"
              onClick={() => { onLeave(); setConfirming(false); }}>
              Leave
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
