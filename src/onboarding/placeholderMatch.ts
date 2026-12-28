/**
 * @fileoverview Is a placeholder's name close to the person asking to join?
 *
 * Captains (Ed 2026-12-28): when someone asks to join a team that has
 * placeholders, the captain is asked "has Jordan Quick played as one of your
 * placeholders?" Names that look close ("Jordan Q.", "J Quick", "jordan")
 * are marked "similar name" in the list so the right spot is easy to spot.
 *
 * This is only a hint for the captain. The database's own best match
 * (picked spot, same email, or the only same name) is separate and stronger.
 */

/** Why the database picked its best match, in the approver's words. */
export const MATCH_REASON: Record<'chosen' | 'email' | 'name', string> = {
  chosen: 'they picked this spot',
  email: 'same email',
  name: 'same name',
};

/** Lower-case name words, without punctuation ("Jordan Q." → ["jordan", "q"]). */
const words = (name: string): string[] =>
  name
    .toLowerCase()
    .split(/[^a-z0-9']+/)
    .map((w) => w.replace(/'/g, ''))
    .filter(Boolean);

/**
 * True when two names share a full word of 2+ letters, or one name's initial
 * stands for a word in the other on the same side (first or last).
 *
 * @example
 * isSimilarName('Jordan Quick', 'Jordan Q.') // true  (shares "jordan")
 * isSimilarName('Jordan Quick', 'J Quick')   // true  (shares "quick")
 * isSimilarName('Jordan Quick', 'J. Q.')     // true  (both initials fit)
 * isSimilarName('Jordan Quick', 'Pat Other') // false
 */
export function isSimilarName(a: string, b: string): boolean {
  const wa = words(a);
  const wb = words(b);
  if (wa.length === 0 || wb.length === 0) return false;

  // A shared full word ("jordan", "quick").
  const full = new Set(wa.filter((w) => w.length >= 2));
  if (wb.some((w) => w.length >= 2 && full.has(w))) return true;

  // Initials only: "J. Q." for "Jordan Quick" (first fits first, last fits last).
  const fits = (x: string, y: string) => x[0] === y[0] && (x.length === 1 || y.length === 1);
  const firstFits = fits(wa[0], wb[0]);
  const lastFits = wa.length > 1 && wb.length > 1 && fits(wa[wa.length - 1], wb[wb.length - 1]);
  return firstFits && lastFits;
}
