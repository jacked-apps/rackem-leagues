/**
 * @fileoverview "You're in the Player Pool": what a player sees on an
 * organization's page once they've joined and the "I joined" message has
 * gone. Their picks aren't stored (they went into that message), so this only
 * offers the two things a player in the pool does next (Ed, 2026-12-09):
 * message the league operator about a spot, or take themselves off the list.
 */

import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface PoolJoinedCardProps {
  ownerName: string;
  /** The league operators in words ("Lee Goperator", "Mike and Ann"). */
  operators: string;
  /** The chat the "I joined" message went to; null when there was nobody to send it to. */
  conversationId: string | null;
  leaving: boolean;
  onLeave: () => void;
}

/** The in-pool card: message the league operator, or leave. */
export function PoolJoinedCard({ ownerName, operators, conversationId, leaving, onLeave }: PoolJoinedCardProps) {
  return (
    <Card>
      <CardHeader><CardTitle>You're in the {ownerName} Player Pool</CardTitle></CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p className="text-muted-foreground">
          You're on the league operator's list of people who want to play.
          {conversationId && ` Looking for a spot? Message ${operators}.`}
        </p>
        <div className="flex flex-wrap gap-2">
          {conversationId && (
            <Button asChild variant="outline"><Link to={`/messages/${conversationId}`}>Message {operators}</Link></Button>
          )}
          <Button variant="ghost" isLoading={leaving} loadingText="Removing..." onClick={onLeave}>
            Remove me from this list
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
