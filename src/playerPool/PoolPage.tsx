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
 *      The picks only go into that message, nothing stores them (Ed,
 *      2026-12-09: specifics belong to the planned "looking for a team" want ads).
 *   5. In the pool: "Message <operators>" (the same chat) and "Remove me from this list".
 *
 * Someone who already belongs (plays on one of its teams, or is its staff)
 * skips all of that (Ed 2026-12-28): team players are put in the pool
 * automatically, so the page says they're part of it and offers the QR code
 * and link to bring friends (PoolMemberCard).

 */

import { useLocation, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from '@/lib/toast';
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
import type { PoolHelloAnswers } from '@/api/mutations/playerPool';
import { PoolInterestsForm } from './PoolInterestsForm';
import { PoolJoinedCard } from './PoolJoinedCard';
import { PoolMemberCard } from './PoolMemberCard';
import { operatorNames } from './poolText';

interface ShellProps { title: string; backTo: string; children: React.ReactNode }

/** Names the page Back returns to. */
const backLabel = (backTo: string) =>
  backTo.startsWith('/find') ? 'Find a League' : backTo.startsWith('/my-teams') ? 'My Teams' : 'Home';

/** The app header (our main navigation) above the page body. */
const Shell = ({ title, backTo, children }: ShellProps) => (
  <div className="min-h-screen bg-muted">
    <PageHeader title={title} backTo={backTo} backLabel={backLabel(backTo)} />
    <div className="mx-auto max-w-md space-y-4 p-4">{children}</div>
  </div>
);

const TRY_AGAIN = 'Could not save. Please try again.';

/** The organization's pool page. */
export function PoolPage() {
  const { poolId, token } = useParams<{ poolId?: string; token?: string }>();
  const { pathname, state } = useLocation();
  // Back returns to where the player came from, passed in link state: the
  // search (with their text still in it) or My Teams. Without it: from the
  // LO's link there is no search, so Home; otherwise Find a League.
  const backTo = (state as { back?: string } | null)?.back ?? (token ? '/' : '/find');
  const queryClient = useQueryClient();
  const { isLoggedIn } = useUser();
  const { member, loading: memberLoading } = useUserProfile();
  const { data: pool, isLoading } = usePublicPlayerPool({ poolId, token });
  const join = useJoinPlayerPool();
  const hello = useSendPlayerPoolHello();
  const leave = useLeavePlayerPool();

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

  /** Step 4: the message to the league operators, with whatever they picked. */
  const sendHello = (answers: PoolHelloAnswers) =>
    hello.mutate({ poolId: pool.pool_id, answers }, {
      onSuccess: (h) => {
        if (!h.ok) return failed(h.reason);
        if (h.reason === 'sent') toast.success(`Sent to ${operators}.`);
      },
      onError: () => toast.error('Could not send. Please try again.'),
    });

  const me = pool.me;

  /** Leave the organization (and its current teams), after the confirm. */
  const leaveOrg = () => leave.mutate(pool.pool_id, {
    // A refusal comes back as ok:false in a successful reply, so check it.
    onSuccess: (r) => {
      if (r.ok) return toast.success(`You left ${pool.owner_name}.`);
      if (r.reason === 'captain') return toast.error(`You're the captain of ${r.teams}. Talk to your league operator before you leave.`);
      failed(r.reason);
    },
    onError: () => toast.error(TRY_AGAIN),
  });
  const currentTeams = me?.current_teams ?? [];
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
  } else if (me?.belongs && !me.opted_out) {
    // Plays here or runs it: known, nothing to join.
    action = (
      <PoolMemberCard ownerName={pool.owner_name} isStaff={!!me.is_staff} shareToken={me.share_token ?? null}
        currentTeams={currentTeams} leaving={leave.isPending} onLeave={leaveOrg} />
    );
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
  } else if (!me.hello_sent) {
    action = (
      <Card>
        <CardHeader>
          <CardTitle>Great! You're in the {pool.owner_name} Player Pool.</CardTitle>
          <p className="text-sm text-muted-foreground">
            We're letting {operators} know you joined. Can we tell them what you're interested in?
          </p>
        </CardHeader>
        <CardContent>
          <PoolInterestsForm ownerName={pool.owner_name} leagues={pool.leagues}
            submitting={hello.isPending} onSubmit={sendHello} />
        </CardContent>
      </Card>
    );
  } else {
    action = (
      <PoolJoinedCard ownerName={pool.owner_name} operators={operators} conversationId={me.hello_conversation_id}
        currentTeams={currentTeams} leaving={leave.isPending} onLeave={leaveOrg} />
    );
  }

  return <Shell title={pool.owner_name} backTo={backTo}><PoolInfoCard pool={pool} />{action}</Shell>;
}
