/**
 * @fileoverview Team-name rules for the team editor that don't depend on the
 * form itself, kept pure so they're easy to test.
 *
 * "BYE" is reserved for the BYE row (status 'bye'). When an operator fills
 * the BYE, the same row becomes a real team; if it kept the name "BYE"
 * players would see a real team that looks like a bye week (Ed hit this on
 * 2026-12-13).
 */

/** True when a name reads as "BYE" (any case, spaces around ignored). */
export function isByeName(name: string): boolean {
  return name.trim().toUpperCase() === 'BYE';
}

/**
 * The name the editor starts with.
 *
 * @param existingName - The team's current name (undefined when adding)
 * @param defaultName - The next free "Team N"
 * @returns The current name, except a BYE being filled starts at the default
 * @example initialTeamName('BYE', 'Team 8') // 'Team 8'
 */
export function initialTeamName(existingName: string | undefined, defaultName: string): string {
  if (!existingName || isByeName(existingName)) return defaultName;
  return existingName;
}

/**
 * Error for a name a real team can't have, or null when it's fine.
 *
 * @param name - The name typed in the editor
 * @example reservedNameError('bye') // 'Pick a team name. "BYE" is reserved for bye weeks.'
 */
export function reservedNameError(name: string): string | null {
  return isByeName(name) ? 'Pick a team name. "BYE" is reserved for bye weeks.' : null;
}
