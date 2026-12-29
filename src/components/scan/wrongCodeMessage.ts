/**
 * @fileoverview What the scanner says when it reads the wrong code (Ed
 * 2026-12-29: say what was scanned and what to scan instead).
 */
import { KIND_LABEL, type CodeKind } from '@/components/qr';

/** "team or organization" from a list of kinds. */
const kindList = (kinds: CodeKind[]) =>
  kinds.map((k) => KIND_LABEL[k].toLowerCase()).join(' or ');

/**
 * @param found The kind that was read, or null when it isn't one of ours.
 * @param wanted The kinds this scanner takes.
 * @returns One plain sentence.
 */
export function wrongCodeMessage(found: CodeKind | null, wanted: CodeKind[]): string {
  if (!found) return "That isn't a Rack'em Leagues code.";
  const was = `That's a ${KIND_LABEL[found].toLowerCase()} code.`;
  if (wanted.length === 1 && wanted[0] === 'player') {
    return `${was} Scan the player's own code: they open My player code on their profile.`;
  }
  if (found === 'player') return `${was} A captain scans it from Edit Team.`;
  return `${was} Scan a ${kindList(wanted)} code instead.`;
}
