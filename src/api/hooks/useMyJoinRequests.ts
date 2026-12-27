/**
 * @fileoverview Hooks for the Waiting for approval card (Ed 2026-12-27):
 * my join requests, taking one back, and dismissing a turned-down one.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchMyJoinRequests, cancelMyJoinRequest, type MyJoinRequest } from '../queries/myJoinRequests';
import { acknowledgeJoinRequest } from '../queries/teamJoin';
import { queryKeys } from '../queryKeys';
import { useUser } from '@/context/useUser';

/** My waiting / turned-down requests; refreshes every minute so an approval shows up. */
export function useMyJoinRequests() {
  const { user } = useUser();
  return useQuery<MyJoinRequest[]>({
    queryKey: queryKeys.teamJoin.mine(),
    queryFn: fetchMyJoinRequests,
    enabled: !!user,
    staleTime: 30 * 1000,
    refetchInterval: 60 * 1000,
  });
}

/** Cancel a waiting request, or dismiss a turned-down one. */
export function useResolveMyJoinRequest() {
  const queryClient = useQueryClient();
  return useMutation<void, Error, { requestId: string; action: 'cancel' | 'dismiss' }>({
    mutationFn: async ({ requestId, action }) => {
      if (action === 'cancel') await cancelMyJoinRequest(requestId);
      else await acknowledgeJoinRequest(requestId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.teamJoin.all });
    },
  });
}
