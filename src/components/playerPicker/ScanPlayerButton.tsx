/**
 * @fileoverview "Scan player" (Ed 2026-12-29): scan a player's own code
 * (My player code on their profile) and hand back that player. One of the
 * Player Picker's actions; what the pick does is the caller's business.
 */
import { useState } from 'react';
import { ScanLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from '@/lib/toast';
import { Scanner } from '@/components/scan/Scanner';
import type { ReadCode } from '@/components/scan/readCode';
import { resolvePlayerCode } from '@/api/queries/playerCode';
import type { PartialMember } from '@/types/member';
import { scannedPlayerProblem } from './scannedPlayerProblem';

interface ScanPlayerButtonProps {
  /** Called with the player whose code was scanned. */
  onPick: (player: PartialMember) => void;
}

/** Opens the scanner for a player's code. */
export function ScanPlayerButton({ onPick }: ScanPlayerButtonProps) {
  const [open, setOpen] = useState(false);

  const take = async (code: ReadCode) => {
    const problem = scannedPlayerProblem(code);
    if (problem) return toast.error(problem);
    try {
      const player = await resolvePlayerCode(code.key);
      if (player) onPick(player);
      else toast.error("That code isn't open anymore. Ask them to show My player code again.");
    } catch {
      toast.error("Couldn't check that code. Check your connection and try again.");
    }
  };

  return (
    <>
      <Button variant="default" loadingText="none" onClick={() => setOpen(true)}>
        <ScanLine className="h-4 w-4" />
        Scan player
      </Button>
      <Scanner open={open} onOpenChange={setOpen} title="Scan a player's code" accept={['player']}
        description="Ask them to open My player code on their profile, then point your camera at it."
        onCode={(code) => void take(code)} />
    </>
  );
}
