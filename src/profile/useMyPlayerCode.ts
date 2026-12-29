/**
 * @fileoverview The life of "My player code" (Ed 2026-12-29): it opens as soon
 * as the profile shows (so it's plainly a QR code, no button to find), and
 * closes when the player leaves the page, so it stops working.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { closeMyPlayerCode, openMyPlayerCode } from '@/api/queries/playerCode';

/**
 * @returns `code` (null until open), `problem` (a sentence, or ''), and
 *   `retry` to try opening again.
 */
export function useMyPlayerCode() {
  const [code, setCode] = useState<string | null>(null);
  const [problem, setProblem] = useState('');
  // Whether a code is open, for the leave-the-page clean-up.
  const live = useRef(false);
  // Only the newest open may show: each open renews the code, so an older
  // reply (e.g. React opening twice in development) is already dead.
  const latest = useRef(0);

  const open = useCallback(async () => {
    const mine = ++latest.current;
    setProblem('');
    try {
      const fresh = await openMyPlayerCode();
      if (mine !== latest.current) return;
      live.current = true;
      setCode(fresh);
    } catch {
      if (mine !== latest.current) return;
      setProblem("Couldn't open your code. Check your connection and try again.");
    }
  }, []);

  // Open on arrival; leaving the page closes it.
  useEffect(() => {
    void open();
    return () => {
      latest.current += 1; // ignore replies that land after leaving
      if (live.current) void closeMyPlayerCode().catch(() => undefined);
    };
  }, [open]);

  return { code, problem, retry: open };
}
