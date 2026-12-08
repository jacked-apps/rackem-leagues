/**
 * @fileoverview An organization's Player Pool page (U4): `/pool/:poolId` (from
 * search; open pools only) and `/pool/join/:token` (the LO's link or QR code;
 * any pool, and joining through it counts as "invited").
 *
 * Public to view. The steps, in order (Ed, 2026-12-08):
 *   1. Signed out: quick registration right here (email code).
 *   2. New person: short profile (name, city, state).
 *   3. "Add me to the pool": they are on the league operator's list at once,
 *      no approval.
 *   4. "Great! You're in ..." asks what they're interested in (all optional);
 *      its button ("Just tell them I'm here" / "Send") messages the league
 *      operators. Shown until that message has gone, so a reload returns here.
 *   5. In the pool: their answers, "Change my answers", "Remove me from this list".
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
import {
  usePublicPlayerPool, useJoinPlayerPool, useLeavePlayerPool, useSendPlayerPoolHello,
} from '@/api/hooks/usePlayerPool';
import { queryKeys } from '@/api/queryKeys';
import { PageHeader } from '@/components/PageHeader';
import { InlineEmailSignIn } from '@/login/InlineEmailSignIn';
import { CompleteProfileForm } from '@/profile/complete/CompleteProfileForm';
import { PoolInfoCard } from './PoolInfoCard';
import { PoolInterestsForm, type PoolAnswers } from './PoolInterestsForm';
import { PoolMyAnswersCard } from './PoolMyAnswersCard';
import { operatorNames } from './poolText';

interface ShellProps { title: string; backTo: string; children: React.ReactNode }

/** The app header (our main navigation) above the page body. */
const Shell = ({ title, backTo, children }: ShellProps) => (
  <div className="min-h-screen bg-muted">
    <PageHeader title={title} backTo={backTo} backLabel={backTo.startsWith('/find') ? 'Find a League' : 'Home'} />
    <div className="mx-auto max-w-md space-y-4 p-4">{children}</div>
  </div>
);

const TRY_AGAIN = 'Could not save. Please try again.';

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
  const hello = useSendPlayerPoolHello();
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

  const operators = operatorNames(pool.operators);
  const base = { poolId: pool.pool_id, token: token ?? null };
  const failed = (reason: string) =>
    toast.error(reason === 'closed' ? 'This pool is only open through the link from the league operator.' : TRY_AGAIN);

  /** Step 3: on the list, no answers yet. */
  const addMe = () =>
    join.mutate(base, { onSuccess: (r) => { if (!r.ok) failed(r.reason); }, onError: () => toast.error(TRY_AGAIN) });

  /** Save answers; on the welcome step, then message the league operators. */
  const save = (a: PoolAnswers, sendHello: boolean) =>
    join.mutate(
      { ...base, leagueIds: a.leagueIds, nights: a.nights, games: a.games, lookingFor: a.lookingFor, note: a.note },
      {
        onSuccess: (r) => {
          if (!r.ok) return failed(r.reason);
          setEditing(false);
          if (!sendHello) return toast.success('Your answers were saved.');
          hello.mutate(pool.pool_id, {
            onSuccess: (h) => (h.reason === 'sent' ? toast.success(`Sent to ${operators}.`) : undefined),
            onError: () => toast.error('Could not send. Please try again.'),
          });
        },
        onError: () => toast.error(TRY_AGAIN),
      },
    );

  const me = pool.me;
  let action: React.ReactNode;
  if (!isLoggedIn) {
    action = (
      <InlineEmailSignIn title="Join the Player Pool"
        returnPath={pathname} onSignedIn={() => queryClient.invalidateQueries({ queryKey: queryKeys.playerPool.all })} />
    );
  } else if (memberLoading) {
    action = <p className="text-muted-foreground">Loading your profile...</p>;
  } else if (!member) {
    return <CompleteProfileForm redirectTo={pathname} />;
  } else if (!me?.in_pool) {
    action = (
      <Card>
        <CardHeader><CardTitle>Join the {pool.owner_name} Player Pool</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p className="text-muted-foreground">
            {pool.owner_name}'s league operators will see your name, phone and email so they can reach you.
          </p>
          <Button onClick={addMe} isLoading={join.isPending} loadingText="Adding...">Add me to the pool</Button>
        </CardContent>
      </Card>
    );
  } else if (!me.hello_sent || editing) {
    const welcome = !me.hello_sent;
    action = (
      <Card>
        <CardHeader>
          <CardTitle>{welcome ? `Great! You're in the ${pool.owner_name} Player Pool.` : 'Change my answers'}</CardTitle>
          {welcome && (
            <p className="text-sm text-muted-foreground">
              We're letting {operators} know you joined. Can we tell them what you're interested in?
            </p>
          )}
        </CardHeader>
        <CardContent>
          <PoolInterestsForm ownerName={pool.owner_name} leagues={pool.leagues} initial={me}
            emptyLabel={welcome ? "Just tell them I'm here" : 'Save'} filledLabel={welcome ? 'Send' : 'Save'}
            submitting={join.isPending || hello.isPending} onSubmit={(a) => save(a, welcome)} />
        </CardContent>
      </Card>
    );
  } else {
    action = (
      <PoolMyAnswersCard me={me} leagues={pool.leagues} leaving={leave.isPending} onChange={() => setEditing(true)}
        onLeave={() => leave.mutate(pool.pool_id, { onSuccess: () => toast.success('You were removed from this list.') })} />
    );
  }

  return <Shell title={pool.owner_name} backTo={backTo}><PoolInfoCard pool={pool} />{action}</Shell>;
}
