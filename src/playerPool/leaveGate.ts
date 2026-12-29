/**
 * @fileoverview Gate for "leaving the pool takes you off your teams" (Ed
 * 2026-12-29: staging only until he tests it; gated item
 * docs/list/2026-12-29-gated-leave-pool-teams.md).
 *
 * In production, someone on a current team there gets no leave option at all
 * (no Leave button, no captain line). Someone with no current team there can
 * still leave the list, as before; for them leaving takes nobody off a team.
 */
import { isProduction } from '@/config/environment';
import type { PoolCurrentTeam } from './types';

/**
 * Whether to show the leave option (button or captain line).
 * @param currentTeams The player's current teams in this organization.
 * @param production Defaults to the real environment; tests pass it in.
 */
export function showLeaveOption(currentTeams: PoolCurrentTeam[], production: boolean = isProduction): boolean {
  return !production || currentTeams.length === 0;
}
