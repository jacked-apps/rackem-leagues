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

/**
 * The first "Team N" no team in the season uses (any case), withdrawn teams
 * included: a withdrawn "Team 5" still shows in old match history, so a new
 * team must not reuse that name (Ed 2026-12-14).
 *
 * @param takenNames - Every team name in the season
 * @example nextDefaultTeamName(['Team 1', 'team 2']) // 'Team 3'
 */
export function nextDefaultTeamName(takenNames: string[]): string {
  const taken = new Set(takenNames.map((n) => n.trim().toUpperCase()));
  let n = 1;
  while (taken.has(`TEAM ${n}`)) n++;
  return `Team ${n}`;
}

/**
 * Error when another team in the season already has this name (any case,
 * spaces around ignored), or null.
 *
 * @param name - The name typed in the editor
 * @param seasonTeams - Every team in the season (id + name)
 * @param selfId - The team being edited (its own name is fine)
 */
export function duplicateNameError(
  name: string,
  seasonTeams: { id: string; name: string }[],
  selfId?: string,
): string | null {
  const wanted = name.trim().toUpperCase();
  const clash = seasonTeams.some((t) => t.id !== selfId && t.name.trim().toUpperCase() === wanted);
  return clash ? 'Another team this season already has that name. Pick a different one.' : null;
}
