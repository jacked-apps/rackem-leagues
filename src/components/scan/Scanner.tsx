/**
 * @fileoverview The one QR scanner (Ed 2026-12-29). Every screen that scans
 * opens this, says which kinds of code it takes, and gets back the code.
 *
 * It only reads: camera on → read a code → right kind? close and hand it back.
 * Wrong kind or not ours? Say so and keep scanning. It never decides what a
 * code does; the screen that opened it does (join a team, add a player...).
 *
 * @example
 * <Scanner open={open} onOpenChange={setOpen} title="Scan a player's code"
 *   accept={['player']} onCode={(code) => addPlayer(code.key)} />
 */
import { useState, type ReactNode } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { CodeKind } from '@/components/qr';
import { readCode, type ReadCode } from './readCode';
import { useQrCamera } from './useQrCamera';
import { wrongCodeMessage } from './wrongCodeMessage';

interface ScannerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** One line under the title: what to point the camera at. */
  description: ReactNode;
  /** The kinds of code this screen takes. */
  accept: CodeKind[];
  /** Called once with the right code; the scanner has closed. */
  onCode: (code: ReadCode) => void;
}

/** Camera view that hands back the first code of a kind it takes. */
export function Scanner({ open, onOpenChange, title, description, accept, onCode }: ScannerProps) {
  const [wrong, setWrong] = useState('');
  const { videoRef, problem } = useQrCamera(open, (text) => {
    const code = readCode(text, window.location.origin);
    if (!code || !accept.includes(code.kind)) {
      setWrong(wrongCodeMessage(code?.kind ?? null, accept));
      return 'keep';
    }
    setWrong('');
    onOpenChange(false);
    onCode(code);
    return 'stop';
  });

  return (
    <Dialog open={open} onOpenChange={(o) => { setWrong(''); onOpenChange(o); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {problem ? (
          <p className="text-sm">{problem}</p>
        ) : (
          <div className="relative aspect-square overflow-hidden rounded-md bg-muted">
            <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
          </div>
        )}
        {wrong && !problem && <p className="text-sm" role="status">{wrong}</p>}
      </DialogContent>
    </Dialog>
  );
}
