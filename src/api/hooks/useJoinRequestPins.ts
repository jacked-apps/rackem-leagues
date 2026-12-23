/**
 * @fileoverview Which chats Messages pins as "Join request" (onboarding 2.2).
 *
 * Combines my pending join requests (useTeamJoinRequests) with my direct
 * chats, and asks which chats are with those requesters
 * (fetchJoinRequestConversations). Empty when nothing is pending, so most
 * people never trigger the lookup.
 */
import { useQuery } from '@tanstack/react-query';
import { useTeamJoinRequests } from './useTeamJoinRequests';
import { fetchJoinRequestConversations } from '../queries/joinRequestConversations';
import { queryKeys } from '../queryKeys';

/** The bits of a conversation row this needs. */
interface ChatRow {
  id: string;
  conversationType: string | null;
  isPastMember?: boolean;
}

const NONE = new Map<string, string>();

/**
 * @param myMemberId - my members.id.
 * @param conversations - my conversation list.
 * @returns conversation id → requester members.id, for the chats to pin.
 */
export function useJoinRequestPins(myMemberId: string | null | undefined, conversations: ChatRow[]): Map<string, string> {
  const { data: requests } = useTeamJoinRequests();
  const requesterIds = [...new Set((requests ?? []).map((r) => r.requester_member_id).filter((id): id is string => !!id))].sort();
  // Direct chats and hand-made groups have no conversation type.
  const chatIds = conversations.filter((c) => !c.conversationType && !c.isPastMember).map((c) => c.id).sort();

  const { data } = useQuery({
    queryKey: queryKeys.teamJoin.requestChats(myMemberId ?? '', requesterIds, chatIds),
    queryFn: () => fetchJoinRequestConversations(myMemberId!, chatIds, requesterIds),
    enabled: !!myMemberId && requesterIds.length > 0 && chatIds.length > 0,
    staleTime: 30 * 1000,
  });
  return data ?? NONE;
}
