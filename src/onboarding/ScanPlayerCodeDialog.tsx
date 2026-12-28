/**
 * @fileoverview Edit Team's "Scan a player's code" (Ed 2026-12-28).
 *
 * The captain or league operator points the camera at a player's "My player
 * code" (on the player's profile). When it's a live code, the dialog closes
 * and hands the player to Edit Team, which drops them into the roster. Other
 * codes and closed codes get a plain line, and scanning carries on.
 */
import { useRef, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useQrCamera } from '@/components/scan/useQrCamera';
import { codeFromScan, resolvePlayerCode } from '@/api/queries/playerCode';
import type { PartialMember } from '@/types';
import { SCAN_PLAYER_TEXT } from './playerCodeRoster';

interface ScanPlayerCodeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The player whose code was scanned. */
  onFound: (member: PartialMember) => void;
}

/** Camera view that reads a player's code and returns that player. */
export function ScanPlayerCodeDialog({ open, onOpenChange, onFound }: ScanPlayerCodeDialogProps) {
  const [line, setLine] = useState('');
  // The camera reads the same code many times a second: check one at a time.
  const busy = useRef(false);

  const check = async (code: string) => {
    busy.current = true;
    setLine(SCAN_PLAYER_TEXT.checking);
    try {
      const member = await resolvePlayerCode(code);
      if (member) {
        setLine('');
        onOpenChange(false);
        onFound(member);
        return;
      }
      setLine(SCAN_PLAYER_TEXT.closed);
    } catch {
      setLine(SCAN_PLAYER_TEXT.failed);
    } finally {
      busy.current = false;
    }
  };

  const { videoRef, problem } = useQrCamera(open, (text) => {
    if (busy.current) return 'keep';
    const code = codeFromScan(text);
    if (!code) setLine(SCAN_PLAYER_TEXT.notPlayerCode);
    else void check(code);
    return 'keep';
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Scan a player's code</DialogTitle>
          <DialogDescription>
            Have the player open My player code on their profile, then point your camera at it.
          </DialogDescription>
        </DialogHeader>
        {problem ? (
          <p className="text-sm">{problem}</p>
        ) : (
          <div className="relative overflow-hidden rounded-md bg-muted aspect-square">
            <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
          </div>
        )}
        {line && !problem && <p className="text-sm" role="status">{line}</p>}
      </DialogContent>
    </Dialog>
  );
}
