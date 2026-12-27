/**
 * @fileoverview The signed-in player's own join requests (Ed 2026-12-27).
 *
 * After asking to join a team, a player used to see only "You're not on any
 * teams yet", with nothing saying a request was waiting. These read and change
 * the caller's own requests for the Waiting for approval card on My Teams.
 * All three RPCs act on the caller's requests only (auth.uid()).
 */
import { supabase } from '@/supabaseClient';

/** One of my requests: waiting, or turned down and not yet dismissed. */
export interface MyJoinRequest {
  requestId: string;
  status: 'pending' | 'rejected';
  createdAt: string;
  teamId: string;
  teamName: string;
  leagueName: string | null;
  captainMemberId: string | null;
  captainName: string | null;
  /** False while the captain is a placeholder, so there's no one to message. */
  captainHasAccount: boolean;
}

interface Row {
  request_id: string;
  status: 'pending' | 'rejected';
  created_at: string;
  team_id: string;
  team_name: string;
  league_name: string | null;
  captain_member_id: string | null;
  captain_name: string | null;
  captain_has_account: boolean;
}

/** My waiting requests, newest first, plus turned-down ones from the last 14 days. */
export async function fetchMyJoinRequests(): Promise<MyJoinRequest[]> {
  const { data, error } = await supabase.rpc('get_my_join_requests');
  if (error) throw error;
  return ((data as Row[] | null) ?? []).map((r) => ({
    requestId: r.request_id,
    status: r.status,
    createdAt: r.created_at,
    teamId: r.team_id,
    teamName: r.team_name,
    leagueName: r.league_name,
    captainMemberId: r.captain_member_id,
    captainName: r.captain_name,
    captainHasAccount: r.captain_has_account,
  }));
}

/**
 * Take back one of my waiting requests.
 *
 * @returns true when it was waiting and is now cancelled
 */
export async function cancelMyJoinRequest(requestId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('cancel_my_join_request', { p_request_id: requestId });
  if (error) throw error;
  return (data as { ok?: boolean } | null)?.ok === true;
}
