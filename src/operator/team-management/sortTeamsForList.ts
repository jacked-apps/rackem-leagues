/**
 * @fileoverview The order of team cards on Manage Teams (Ed 2026-12-13):
 * the BYE last (it needs the least attention), everything else by name, with
 * numbers compared as numbers so "Team 10" comes after "Team 9".
 *
 * Display only: the shared teams query stays newest-first, since other
 * screens use it.
 */

/** Teams sorted for the Manage Teams list, without changing the input. */
export function sortTeamsForList<T extends { team_name: string; status?: string | null }>(teams: T[]): T[] {
  return [...teams].sort((a, b) => {
    const aBye = a.status === 'bye' ? 1 : 0;
    const bBye = b.status === 'bye' ? 1 : 0;
    if (aBye !== bBye) return aBye - bBye;
    return a.team_name.localeCompare(b.team_name, undefined, { numeric: true, sensitivity: 'base' });
  });
}
