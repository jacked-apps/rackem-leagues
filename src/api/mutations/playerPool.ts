/**
 * @fileoverview Write operations for the Player Pool. Each wraps one SECURITY
 * DEFINER RPC; the RPC checks who may do it and returns `{ ok, reason }`.
 * Plan: docs/plans/2026-12-01-001-feat-player-pool-plan.md.
 */

import { supabase } from '@/supabaseClient';
import type { LookingFor, Weekday } from '@/playerPool/types';

/** The `{ ok, reason }` every Player Pool write returns. */
export interface PoolWriteResult {
  ok: boolean;
  /** e.g. 'saved', 'joined', 'left', 'not_allowed', 'not_signed_in', 'closed', 'not_found' */
  reason: string;
}

async function call(fn: string, args: Record<string, unknown>): Promise<PoolWriteResult> {
  // The RPC name is one of ours; the typed client can't narrow a variable name.
  const { data, error } = await supabase.rpc(fn as 'set_player_pool_open', args as never);
  if (error) throw new Error(error.message);
  return data as unknown as PoolWriteResult;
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
 * Join a pool, or change your answers. Through the link (`token`) you're
 * "invited"; through search you're a "prospect" (open pools only).
 *
 * @param input - The pool, the link token if you came by link, and your answers
 */
export function joinPlayerPool(input: {
  poolId: string;
  token: string | null;
  nights: Weekday[];
  lookingFor: LookingFor;
  note?: string;
}): Promise<PoolWriteResult> {
  return call('join_player_pool', {
    p_pool_id: input.poolId, p_token: input.token, p_nights: input.nights,
    p_looking_for: input.lookingFor, p_note: input.note ?? null,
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
