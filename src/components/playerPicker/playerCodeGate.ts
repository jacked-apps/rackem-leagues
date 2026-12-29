/**
 * @fileoverview Gate for player codes (Ed 2026-12-29: staging only until he
 * scans one with a real phone camera; gated item
 * docs/list/2026-12-29-gated-player-codes.md).
 *
 * In production: no "Scan player" in Edit Team's Add a player window, no
 * "My player code" on Profile, and no /player-code page. Staging and local
 * show all three. Gate them together: showing a code nobody can scan (or a
 * scanner with no code to point at) confuses people.
 */
import { isProduction } from '@/config/environment';

/**
 * Whether player codes (show + scan) are turned on.
 * @param production Defaults to the real environment; tests pass it in.
 */
export function showPlayerCodes(production: boolean = isProduction): boolean {
  return !production;
}
