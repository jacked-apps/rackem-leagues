/**
 * @fileoverview "Waiting for approval" on My Teams (Ed 2026-12-27).
 *
 * A player who asked to join a team saw only "You're not on any teams yet"
 * until the captain approved. This card says the request is waiting, with
 * Message the captain (to nudge) and Cancel request (wrong team). A turned-down
 * request says so once, with OK to dismiss. Approval needs nothing here: the
 * team appears and the existing "you're in" popup shows.
 *
 * Renders nothing when the player has no such requests.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from '@/lib/toast';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Hourglass, XCircle } from 'lucide-react';
import { useMyJoinRequests, useResolveMyJoinRequest } from '@/api/hooks/useMyJoinRequests';
import { useMemberId } from '@/api/hooks';
import { createOrOpenConversation } from '@/api/mutations/conversations';
import type { MyJoinRequest } from '@/api/queries/myJoinRequests';

/** "Dec 27" */
function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/** One request's row. */
function RequestRow({ r }: { r: MyJoinRequest }) {
  const navigate = useNavigate();
  const myMemberId = useMemberId();
  const resolve = useResolveMyJoinRequest();
  const [opening, setOpening] = useState(false);
  const captain = r.captainName ?? 'The captain';

  const message = async () => {
    if (!myMemberId || !r.captainMemberId) return;
    setOpening(true);
    try {
      const { conversationId } = await createOrOpenConversation({ userId1: myMemberId, userId2: r.captainMemberId });
      navigate(`/messages/${conversationId}`);
    } catch {
      toast.error('Could not open a chat. Please try again.');
    } finally {
      setOpening(false);
    }
  };

  if (r.status === 'rejected') {
    return (
      <div className="space-y-2">
        <p className="font-medium flex items-center gap-2">
          <XCircle className="h-4 w-4 shrink-0" aria-hidden />
          Not added to {r.teamName} this time
        </p>
        <p className="text-sm text-muted-foreground">
          {captain} didn't add you from your request on {shortDate(r.createdAt)}. If you think that's a
          mistake, check with them.
        </p>
        <Button variant="outline" size="sm" loadingText="none" isLoading={resolve.isPending}
          onClick={() => resolve.mutate({ requestId: r.requestId, action: 'dismiss' })}>
          OK
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="font-medium flex items-center gap-2">
        <Hourglass className="h-4 w-4 shrink-0" aria-hidden />
        Waiting for approval: {r.teamName}
      </p>
      <p className="text-sm text-muted-foreground">
        You asked to join on {shortDate(r.createdAt)}. {captain} will look at it soon, and the team shows
        up here once you're added.
      </p>
      <div className="flex flex-wrap gap-2">
        {r.captainHasAccount && r.captainMemberId && myMemberId && (
          <Button variant="outline" size="sm" isLoading={opening} loadingText="Opening…" onClick={message}>
            Message {r.captainName ?? 'the captain'}
          </Button>
        )}
        <Button variant="ghost" size="sm" loadingText="Cancelling…" isLoading={resolve.isPending}
          onClick={() => resolve.mutate({ requestId: r.requestId, action: 'cancel' })}>
          Cancel request
        </Button>
      </div>
    </div>
  );
}

/** The card; nothing when there are no waiting or turned-down requests. */
export function MyJoinRequestsCard() {
  const { data: requests = [] } = useMyJoinRequests();
  if (requests.length === 0) return null;
  return (
    <Card>
      <CardContent className="p-4 space-y-4">
        {requests.map((r) => <RequestRow key={r.requestId} r={r} />)}
      </CardContent>
    </Card>
  );
}
