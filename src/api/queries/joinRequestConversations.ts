/**
 * @fileoverview Which of my chats are with someone whose join request is
 * waiting on me (onboarding 2.2).
 *
 * A join request arrives as a direct message from the player (database
 * trigger, supabase/migrations/20261223000039_join_request_alerts.sql). While
 * the request is pending, Messages pins that chat to the top and labels it
 * "Join request". Nothing is stored for the pin: it is worked out from the
 * pending requests, so it drops off by itself once the request is approved,
 * declined or expires.
 */
import { supabase } from '@/supabaseClient';

/**
 * The conversations, among `conversationIds`, that are two-person chats
 * between me and one of `requesterIds`.
 *
 * @param myMemberId - my members.id.
 * @param conversationIds - my conversations to look in (direct chats).
 * @param requesterIds - members.id of people with a request pending on me.
 * @returns conversation id → the requester in it.
 * @throws on a query error.
 */
export async function fetchJoinRequestConversations(
  myMemberId: string,
  conversationIds: string[],
  requesterIds: string[],
): Promise<Map<string, string>> {
  const found = new Map<string, string>();
  if (conversationIds.length === 0 || requesterIds.length === 0) return found;

  const { data, error } = await supabase
    .from('conversation_participants')
    .select('conversation_id, user_id')
    .in('conversation_id', conversationIds)
    .is('left_at', null);
  if (error) throw error;

  // Group the active participants per conversation; keep the ones that are
  // exactly me + one requester (a group chat with them doesn't count).
  const people = new Map<string, string[]>();
  for (const row of data ?? []) {
    const list = people.get(row.conversation_id) ?? [];
    list.push(row.user_id);
    people.set(row.conversation_id, list);
  }
  const requesters = new Set(requesterIds);
  for (const [conversationId, ids] of people) {
    if (ids.length !== 2 || !ids.includes(myMemberId)) continue;
    const other = ids.find((id) => id !== myMemberId);
    if (other && requesters.has(other)) found.set(conversationId, other);
  }
  return found;
}
