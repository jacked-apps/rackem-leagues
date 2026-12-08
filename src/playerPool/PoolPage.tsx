/**
 * @fileoverview An organization's Player Pool page (U4): `/pool/:poolId` (from
 * search; open pools only) and `/pool/join/:token` (the LO's link or QR code;
 * any pool, and joining through it counts as "invited").
 *
 * Public to view. To join, a visitor signs in right here (email code), fills
 * in a short profile if they're new, then answers which nights, what they're
 * looking for, and an optional note. Someone already in the pool sees their
 * answers and can change them or leave ("Remove me from this list").
 *
 * GATED: both routes exist only outside production
 * (docs/list/2026-12-01-gated-player-pool.md).
 */

import { useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useUser } from '@/context/useUser';
import { useUserProfile } from '@/api/hooks/useUserProfile';
import { usePublicPlayerPool, useJoinPlayerPool, useLeavePlayerPool } from '@/api/hooks/usePlayerPool';
import { queryKeys } from '@/api/queryKeys';
import { PageHeader } from '@/components/PageHeader';
import { InlineEmailSignIn } from '@/login/InlineEmailSignIn';
import { CompleteProfileForm } from '@/profile/complete/CompleteProfileForm';
import { PoolInfoCard } from './PoolInfoCard';
import { PoolJoinForm, type PoolAnswers } from './PoolJoinForm';
import { lookingForLabel, nightsLabel } from './poolText';

interface ShellProps { title: string; backTo: string; children: React.ReactNode }

/** The app header (our main navigation) above the page body. */
const Shell = ({ title, backTo, children }: ShellProps) => (
  <div className="min-h-screen bg-muted">
    <PageHeader title={title} backTo={backTo} backLabel={backTo.startsWith('/find') ? 'Find a League' : 'Home'} />
    <div className="mx-auto max-w-md space-y-4 p-4">{children}</div>
  </div>
);

/** The organization's pool page. */
export function PoolPage() {
  const { poolId, token } = useParams<{ poolId?: string; token?: string }>();
  const { pathname, state } = useLocation();
  // Back returns to the search the player came from (with their text still in
  // it); from the LO's link there is no search, so back goes Home.
  const backTo = (state as { back?: string } | null)?.back ?? (token ? '/' : '/find');
  const queryClient = useQueryClient();
  const { isLoggedIn } = useUser();
  const { member, loading: memberLoading } = useUserProfile();
  const { data: pool, isLoading } = usePublicPlayerPool({ poolId, token });
  const join = useJoinPlayerPool();
  const leave = useLeavePlayerPool();
  const [editing, setEditing] = useState(false);

  if (isLoading) return <Shell title="Player Pool" backTo={backTo}><p className="text-muted-foreground">Loading...</p></Shell>;
  if (!pool) {
    return (
      <Shell title="Player Pool" backTo={backTo}>
        <Card><CardHeader><CardTitle>This page isn't available</CardTitle></CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            The link may be old, or the organization isn't taking players through search right now.
            Ask the league operator for their link.
          </CardContent></Card>
      </Shell>
    );
  }

  const save = (a: PoolAnswers) =>
    join.mutate(
      { poolId: pool.pool_id, token: token ?? null, nights: a.nights, lookingFor: a.lookingFor, note: a.note },
      {
        onSuccess: (r) => {
          if (!r.ok) return toast.error(r.reason === 'closed' ? 'This pool is only open through the link from the league operator.' : 'Could not join. Please try again.');
          setEditing(false);
          toast.success(`You're in the ${pool.owner_name} Player Pool.`);
        },
        onError: () => toast.error('Could not join. Please try again.'),
      },
    );

  const me = pool.me;
  let action: React.ReactNode;
  if (!isLoggedIn) {
    action = (
      <InlineEmailSignIn title="Sign in to join the Player Pool" subtitle="New here? The code creates your account."
        returnPath={pathname} onSignedIn={() => queryClient.invalidateQueries({ queryKey: queryKeys.playerPool.all })} />
    );
  } else if (memberLoading) {
    action = <p className="text-muted-foreground">Loading your profile...</p>;
  } else if (!member) {
    return <CompleteProfileForm redirectTo={pathname} />;
  } else if (me?.in_pool && !editing) {
    action = (
      <Card>
        <CardHeader><CardTitle>You're in the Player Pool</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>Nights: {nightsLabel(me.nights)}</p>
          <p>Looking for: {lookingForLabel(me.looking_for)}</p>
          {me.player_note && <p>Your note: {me.player_note}</p>}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setEditing(true)}>Change my answers</Button>
            <Button variant="ghost" isLoading={leave.isPending} loadingText="Removing..."
              onClick={() => leave.mutate(pool.pool_id, { onSuccess: () => toast.success('You were removed from this list.') })}>
              Remove me from this list
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  } else {
    action = (
      <Card>
        <CardHeader><CardTitle>{me?.in_pool ? 'Change my answers' : 'Add me to the Player Pool'}</CardTitle></CardHeader>
        <CardContent>
          <PoolJoinForm ownerName={pool.owner_name} initial={me} submitting={join.isPending}
            submitLabel={me?.in_pool ? 'Save' : 'Add me to the pool'} onSubmit={save} />
        </CardContent>
      </Card>
    );
  }

  return <Shell title={pool.owner_name} backTo={backTo}><PoolInfoCard pool={pool} />{action}</Shell>;
}
