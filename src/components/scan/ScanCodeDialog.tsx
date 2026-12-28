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
 * get a plain "not a Rack'em Leagues code" and scanning continues.
 */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { scannedLink } from './scannedLink';
import { loadQrScanner } from './loadQrScanner';

interface ScanCodeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Why the camera didn't start, in words a player can act on. */
function cameraProblem(err: unknown): string {
  const name = (err as { name?: string } | null)?.name ?? String(err);
  if (/NotAllowed|Permission/i.test(name)) {
    return 'The camera is blocked for this site. Allow it in your browser settings, or use your phone\'s camera app to scan the code.';
  }
  if (/NotFound|no camera/i.test(name)) return 'No camera found on this device.';
  return 'The camera couldn\'t start. Try again, or use your phone\'s camera app to scan the code.';
}

/** Camera view that opens the scanned Rack'em link. */
export function ScanCodeDialog({ open, onOpenChange }: ScanCodeDialogProps) {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [problem, setProblem] = useState('');
  const [notOurs, setNotOurs] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let scanner: { stop(): void; destroy(): void } | null = null;
    setProblem('');
    setNotOurs(false);

    void (async () => {
      const QrScanner = await loadQrScanner();
      if (cancelled || !videoRef.current) return;
      const s = new QrScanner(
        videoRef.current,
        (result) => {
          const link = scannedLink(result.data, window.location.origin);
          if (link.kind === 'not-ours') {
            setNotOurs(true);
            return;
          }
          s.stop();
          onOpenChange(false);
          if (link.kind === 'here') navigate(link.path);
          else window.location.assign(link.url);
        },
        { returnDetailedScanResult: true, preferredCamera: 'environment', highlightScanRegion: true },
      );
      scanner = s;
      try {
        await s.start();
      } catch (err) {
        if (!cancelled) setProblem(cameraProblem(err));
      }
    })().catch((err) => {
      if (!cancelled) setProblem(cameraProblem(err));
    });

    return () => {
      cancelled = true;
      scanner?.destroy();
    };
  }, [open, navigate, onOpenChange]);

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
        {notOurs && !problem && (
          <p className="text-sm">That code isn't a Rack'em Leagues code. Keep pointing at the team's or organization's QR code.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
