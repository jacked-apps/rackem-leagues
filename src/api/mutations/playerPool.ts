/**
 * @fileoverview Write operations for the Player Pool. Each wraps one SECURITY
 * DEFINER RPC; the RPC checks who may do it and returns `{ ok, reason }`.
 * Plan: docs/plans/2026-12-01-001-feat-player-pool-plan.md.
 */

import { supabase } from '@/supabaseClient';
import type { GameType, LookingFor, Weekday } from '@/playerPool/types';

/** The `{ ok, reason }` every Player Pool write returns. */
export interface PoolWriteResult {
  ok: boolean;
  /** e.g. 'saved', 'joined', 'left', 'not_allowed', 'not_signed_in', 'closed', 'not_found' */
  reason: string;
  /** leave_player_pool refusing a captain: the teams they captain. */
  teams?: string;
  /** leave_player_pool: the teams they were taken off. */
  removed_from?: string[];
}

async function call(fn: string, args: Record<string, unknown>): Promise<PoolWriteResult> {
  // The RPC name is one of ours; the typed client can't narrow a variable name.
  const { data, error } = await supabase.rpc(fn as 'set_player_pool_open', args as never);
  if (error) throw new Error(error.message);
  return data as unknown as PoolWriteResult;
}

/**
 * Put a Player Pool member on a team (onboarding 2.6). Staff only. Reasons:
 * 'added', or 'not_staff' / 'not_open' (bye or finished season) /
 * 'not_in_pool' / 'already_on_team'.
 *
 * @param input - The team and the member
 */
export function addPoolMemberToTeam(input: { teamId: string; memberId: string }): Promise<PoolWriteResult> {
  return call('add_pool_member_to_team', { p_team_id: input.teamId, p_member_id: input.memberId });
}

/**
 * Open (findable in search) or close (link only) a pool. Staff only.
 *
 * @param poolId - The pool
 * @param isOpen - True to open
 */
export function setPlayerPoolOpen(poolId: string, isOpen: boolean): Promise<PoolWriteResult> {
  return call('set_player_pool_open', { p_pool_id: poolId, p_is_open: isOpen });
}

/**
 * "Add me to the pool". Through the link (`token`) you're "invited"; through
 * search you're a "prospect" (open pools only).
 *
 * @param input - The pool, and the link token if you came by link
 */
export function joinPlayerPool(input: { poolId: string; token: string | null }): Promise<PoolWriteResult> {
  return call('join_player_pool', { p_pool_id: input.poolId, p_token: input.token });
}

/** What a player picked on "Can we tell them what you're interested in?" (all optional). */
export interface PoolHelloAnswers {
  /** Running leagues of this organization they ticked (others are dropped). */
  leagueIds: string[];
  nights: Weekday[];
  games: GameType[];
  lookingFor: LookingFor | null;
  note: string;
}

/**
 * "Just tell them I'm here" / "Send": a message FROM the player to the
 * organization's league operators, with their picks written into it. The
 * picks are not stored anywhere else (Ed, 2026-12-09). Sent once per joining;
 * a second press comes back `already_sent`.
 *
 * @param input - The pool they just joined, and what they picked
 * @returns reason 'sent' | 'already_sent' | 'no_operator' (nobody to tell; counted as done) | 'not_in_pool' | 'not_signed_in'
 */
export function sendPlayerPoolHello(input: { poolId: string; answers: PoolHelloAnswers }): Promise<PoolWriteResult> {
  const a = input.answers;
  return call('send_player_pool_hello', {
    p_pool_id: input.poolId, p_league_ids: a.leagueIds, p_nights: a.nights, p_games: a.games,
    p_looking_for: a.lookingFor, p_note: a.note || null,
  });
}

/**
 * Leave a pool: "don't contact me". A previous player stays in the history,
 * marked opted out.
 *
 * @param poolId - The pool
 */
export function leavePlayerPool(poolId: string): Promise<PoolWriteResult> {
  return call('leave_player_pool', { p_pool_id: poolId });
}

/**
 * Hide / un-hide a player, or set the private owner note. Staff only.
 * Leave a field undefined to keep it; an empty note clears it.
 *
 * @param input - The pool, the player, and what to change
 */
export function setPoolMember(input: {
  poolId: string;
  memberId: string;
  hidden?: boolean;
  ownerNote?: string;
}): Promise<PoolWriteResult> {
  return call('set_pool_member', {
    p_pool_id: input.poolId, p_member_id: input.memberId,
    p_hidden: input.hidden ?? null, p_owner_note: input.ownerNote ?? null,
  });
}
