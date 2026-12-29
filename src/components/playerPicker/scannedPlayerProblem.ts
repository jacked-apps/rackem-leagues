/**
 * @fileoverview A player code read while ADDING a player can still be the
 * wrong one: a placeholder's claim link is a player code too, but it's for
 * the player to claim their spot, not for adding (Ed 2026-12-29).
 */
import type { ReadCode } from '@/components/scan/readCode';

/**
 * @returns A sentence to show, or null when the code can be looked up.
 */
export function scannedPlayerProblem(code: ReadCode): string | null {
  if (code.path.startsWith('/claim-player')) {
    return "That's a placeholder's claim code. Give it to the player so they can claim their spot.";
  }
  return null;
}
