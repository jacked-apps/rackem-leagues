/**
 * @fileoverview Invite a Friend (Ed 2026-12-22): "it should be stupid easy
 * to get into a player pool." Any signed-in player opens it from the menu
 * and gets, for each organization they belong to, a ready-to-send message,
 * the link and a QR code for that organization's Player Pool. Text it, DM
 * it, email it, or let a friend scan it.
 *
 * A friend who already plays taps Join. A new one enters their email and the
 * emailed code on the pool page, then they're in.
 *
 * "Belongs" (on staff, in the pool, or on a team there) is decided by the
 * get_my_invite_pools RPC. With none, the page points to Find a League.
 */
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/PageHeader';
import { useMemberId } from '@/api/hooks';
import { useMyInvitePools } from '@/api/hooks/usePlayerPool';
import { PoolInviteShare } from './PoolInviteShare';

/** Every organization the player belongs to, each with its Player Pool invite. */
export function InviteFriendPage() {
  const memberId = useMemberId();
  const { data: pools, isLoading, isError } = useMyInvitePools(memberId);

  return (
    <div className="min-h-screen bg-muted">
      <PageHeader backTo="/" backLabel="Home" title="Invite a Friend" />
      <div className="container mx-auto max-w-2xl space-y-4 px-4 py-6">
        <p className="text-sm text-muted-foreground">
          Each organization you play in has its own QR code. Let a friend scan it to join that
          organization&apos;s Player Pool, or send them the link. If they already play, it&apos;s one tap.
          If they&apos;re new, they enter their email and a code we send them, and they&apos;re in.
        </p>

        {isLoading && <p className="text-sm text-muted-foreground">Loading your organizations…</p>}
        {isError && <p className="text-sm text-muted-foreground">Couldn&apos;t load your organizations. Try again.</p>}

        {pools?.length === 0 && (
          <Card>
            <CardContent className="space-y-3 pt-6">
              <p>You&apos;re not part of an organization yet, so there&apos;s nothing to invite a friend to.</p>
              <Button asChild variant="outline">
                <Link to="/find">Find a league</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {pools?.map((p) => (
          <Card key={p.poolId}>
            <CardHeader>
              <CardTitle>{p.organizationName}</CardTitle>
            </CardHeader>
            <CardContent>
              <PoolInviteShare organizationName={p.organizationName} joinToken={p.joinToken} />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
