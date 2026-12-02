/**
 * @fileoverview The LO's Player Pool card on Organization Settings (U2):
 * open / closed, the share link, and its QR code.
 *
 * Open = the organization shows up when players search. Closed = only people
 * with the link can find it. Organization pools start open (Ed: LOs want to
 * grow). The state is always written out in words, never shown by color alone
 * (Ed is colorblind).
 *
 * GATED: rendered only outside production (see OrganizationSettings and the
 * gated item docs/list/2026-12-01-gated-player-pool.md).
 */

import { Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { InfoButton } from '@/components/InfoButton';
import { ShareLinkSection } from '@/components/invite';
import { isStaging } from '@/config/environment';
import { useOrganizationPlayerPool, useSetPlayerPoolOpen } from '@/api/hooks/usePlayerPool';

interface PlayerPoolSettingsCardProps {
  /** The organization whose pool this is. */
  organizationId: string;
  /** Shown in the ready-to-send invite message. */
  organizationName: string;
}

/** Card with the open/closed switch and the pool's share link + QR code. */
export function PlayerPoolSettingsCard({ organizationId, organizationName }: PlayerPoolSettingsCardProps) {
  const { data: pool, isLoading } = useOrganizationPlayerPool(organizationId);
  const setOpen = useSetPlayerPoolOpen();

  if (isLoading || !pool) return null;

  const link = `${window.location.origin}/pool/join/${pool.joinToken}`;
  const message = `Want to play pool with ${organizationName}? Tap to join our Player Pool and tell us which nights you can play: ${link}`;

  const toggle = (isOpen: boolean) =>
    setOpen.mutate(
      { poolId: pool.poolId, isOpen },
      { onError: () => toast.error('Could not save. Please try again.') },
    );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Player Pool
          <InfoButton title="Player Pool">
            Players who want to play for you: people who joined through search or your link, plus everyone
            who has ever played in your leagues. Use it to build teams.
          </InfoButton>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <Label htmlFor="pool-open">{pool.isOpen ? 'Open' : 'Closed'}</Label>
            <p className="text-sm text-muted-foreground">
              {pool.isOpen
                ? 'Players can find your organization in search.'
                : 'Hidden from search. Only people with your link can join.'}
            </p>
          </div>
          <Switch
            id="pool-open"
            checked={pool.isOpen}
            disabled={setOpen.isPending}
            onCheckedChange={toggle}
            aria-label="Let players find my organization in search"
          />
        </div>
        <Button asChild variant="outline">
          <Link to={`/player-pool/${organizationId}`}>Open the Player Pool</Link>
        </Button>
        <ShareLinkSection registrationLink={link} shareMessage={message} isStaging={isStaging} />
      </CardContent>
    </Card>
  );
}
