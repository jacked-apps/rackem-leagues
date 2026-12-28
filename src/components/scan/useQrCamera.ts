/**
 * @fileoverview The camera part of our QR scanners, shared by "Scan a QR code"
 * (ScanCodeDialog) and Edit Team's "Scan a player's code"
 * (ScanPlayerCodeDialog).
 *
 * While `open`, it starts the back camera in the <video> you attach `videoRef`
 * to and calls `onText` with each code it reads. `onText` returns 'stop' when
 * the code was the right one (the camera stops) or 'keep' to keep scanning.
 * The scanner library loads only when a scanner opens.
 */
import { useEffect, useRef, useState } from 'react';
import { loadQrScanner } from './loadQrScanner';

/** What to do after a code is read. */
export type ScanDecision = 'stop' | 'keep';

/** Why the camera didn't start, in words a player can act on. */
export function cameraProblem(err: unknown): string {
  const name = (err as { name?: string } | null)?.name ?? String(err);
  if (/NotAllowed|Permission/i.test(name)) {
    return 'The camera is blocked for this site. Allow it in your browser settings, or use your phone\'s camera app to scan the code.';
  }
  if (/NotFound|no camera/i.test(name)) return 'No camera found on this device.';
  return 'The camera couldn\'t start. Try again, or use your phone\'s camera app to scan the code.';
}

/**
 * Run the camera while `open`.
 *
 * @param open - whether the scanner is showing
 * @param onText - called with each code read; return 'stop' or 'keep'
 * @returns `videoRef` for the <video>, and `problem` (empty when the camera is fine)
 */
export function useQrCamera(open: boolean, onText: (text: string) => ScanDecision) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [problem, setProblem] = useState('');
  // The latest onText, so a new function each render doesn't restart the camera.
  const onTextRef = useRef(onText);
  onTextRef.current = onText;

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let scanner: { stop(): void; destroy(): void } | null = null;
    setProblem('');

    void (async () => {
      const QrScanner = await loadQrScanner();
      if (cancelled || !videoRef.current) return;
      const s = new QrScanner(
        videoRef.current,
        (result) => {
          if (onTextRef.current(result.data) === 'stop') s.stop();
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
  }, [open]);

  return { videoRef, problem };
}
