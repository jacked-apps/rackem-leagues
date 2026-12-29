/**
 * @fileoverview The life of "My player code" (Ed 2026-12-28/29): Show opens a
 * fresh code; Hide, or leaving the page, closes it so it stops working.
 */
import { useEffect, useRef, useState } from 'react';
import { closeMyPlayerCode, openMyPlayerCode } from '@/api/queries/playerCode';

/**
 * @returns `code` (null when hidden), `opening`, `problem` (a sentence, or
 *   ''), and `show` / `hide`.
 */
export function useMyPlayerCode() {
  const [code, setCode] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const [problem, setProblem] = useState('');
  // Whether a code is open, for the leave-the-page clean-up.
  const live = useRef(false);

  const show = async () => {
    setOpening(true);
    setProblem('');
    try {
      setCode(await openMyPlayerCode());
      live.current = true;
    } catch {
      setProblem("Couldn't open your code. Check your connection and try again.");
    } finally {
      setOpening(false);
    }
  };

  const hide = () => {
    setCode(null);
    live.current = false;
    void closeMyPlayerCode().catch(() => undefined);
  };

  // Leaving the page closes the code.
  useEffect(() => () => {
    if (live.current) void closeMyPlayerCode().catch(() => undefined);
  }, []);

  return { code, opening, problem, show, hide };
}
