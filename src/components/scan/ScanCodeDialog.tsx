/**
 * @fileoverview The in-app QR scanner (Ed 2026-12-27).
 *
 * Ed's at-the-venue flow: a new player taps Scan a QR code on My Teams, points
 * the phone at the captain's Team QR code, and lands on that team's
 * Ask to join. The browser asks once to use the camera; no phone app needed.
 * (A phone's own camera app reads the same codes; this keeps players in the
 * app.)
 *
 * The scanner library loads only when the dialog opens, so it costs nothing
 * on other pages. Our links open in the app (see scannedLink); other codes
 * get a plain "not a Rack'em Leagues code" and scanning continues. The camera
 * part is useQrCamera (shared with Edit Team's player-code scanner).
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { scannedLink } from './scannedLink';
import { useQrCamera } from './useQrCamera';
import { codeFromScan } from '@/api/queries/playerCode';

interface ScanCodeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Camera view that opens the scanned Rack'em link. */
export function ScanCodeDialog({ open, onOpenChange }: ScanCodeDialogProps) {
  const navigate = useNavigate();
  const [notOurs, setNotOurs] = useState(false);
  const [playerCode, setPlayerCode] = useState(false);
  const { videoRef, problem } = useQrCamera(open, (text) => {
    // A player's code is for Edit Team's scanner, not for opening.
    if (codeFromScan(text)) {
      setPlayerCode(true);
      setNotOurs(false);
      return 'keep';
    }
    setPlayerCode(false);
    const link = scannedLink(text, window.location.origin);
    if (link.kind === 'not-ours') {
      setNotOurs(true);
      return 'keep';
    }
    setNotOurs(false);
    onOpenChange(false);
    if (link.kind === 'here') navigate(link.path);
    else window.location.assign(link.url);
    return 'stop';
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Scan a QR code</DialogTitle>
          <DialogDescription>
            Point your camera at a team's QR code to ask to join the team, or at an organization's QR code to join its Player Pool. Your browser may ask to use the camera first.
          </DialogDescription>
        </DialogHeader>
        {problem ? (
          <p className="text-sm">{problem}</p>
        ) : (
          <div className="relative overflow-hidden rounded-md bg-muted aspect-square">
            <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
          </div>
        )}
        {playerCode && !problem && (
          <p className="text-sm">That's a player's code. Captains and league operators scan it from Edit Team on their team.</p>
        )}
        {notOurs && !problem && (
          <p className="text-sm">That code isn't a Rack'em Leagues code. Keep pointing at the team's or organization's QR code.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
