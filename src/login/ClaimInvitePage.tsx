/**
 * @fileoverview The page an email invite opens (/claim-player). Onboarding
 * overhaul 2.1 (Ed 2026-12-22): one tap from the email to the team, no
 * password, no typing the email you just came from.
 *
 * Steps, in order:
 *   1. Signed out, link has a sign-in key (`th`/`tt`): the whole invite
 *      (InviteLanding) with Accept and join / This isn't me (Ed 2026-12-23).
 *      Accept is the old Continue. Only that tap uses the one-time
 *      key, so an email virus-scanner that opens the link can't use it up.
 *   2. Signed out, no key or it was used/expired: the same greeting with the
 *      email sign-in box, already filled in with the invited address.
 *   3. Signed in, no profile yet: the profile form with first and last name
 *      filled in from the placeholder (editable). Saving reloads this page.
 *   4. Signed in with a profile: the existing claim screen (ClaimPlayer):
 *      the placeholder's team and history, Join, and "This isn't me". Join
 *      merges the placeholder into their new profile.
 */

import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useUser } from '@/context/useUser';
import { useUserProfile } from '@/api/hooks/useUserProfile';
import { queryKeys } from '@/api/queryKeys';
import { fetchInviteDetails } from '@/api/queries/inviteDetails';
import { signInWithEmailLink } from '@/login/passwordlessAuth';
import { InlineEmailSignIn } from '@/login/InlineEmailSignIn';
import { CompleteProfileForm } from '@/profile/complete/CompleteProfileForm';
import { JoinStatusCard } from '@/onboarding/components/JoinStatusCard';
import { ClaimPlayer } from '@/login/ClaimPlayer';
import { InviteLanding } from '@/login/InviteLanding';

/** Centered column, same as the team join page. */
const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen bg-muted flex items-start justify-center p-4">
    <div className="w-full max-w-md mt-12">{children}</div>
  </div>
);

export const ClaimInvitePage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const token = params.get('token') ?? '';
  const keyHash = params.get('th');
  const keyType = params.get('tt');
  const { isLoggedIn, loading: userLoading, setUser, setIsLoggedIn } = useUser();
  const { member, loading: memberLoading } = useUserProfile();
  const invite = useQuery({
    queryKey: queryKeys.teamJoin.invite(token),
    queryFn: () => fetchInviteDetails(token),
    enabled: !!token,
  });
  const [continuing, setContinuing] = useState(false);
  const [linkError, setLinkError] = useState('');

  // The page without the one-time key: where sign-in and the profile form
  // come back to (the key is single-use, so it must not ride along).
  const claimPath = `/claim-player?claim=${params.get('claim') ?? ''}&token=${token}`;
  const dropKey = () => {
    params.delete('th');
    params.delete('tt');
    setParams(params, { replace: true });
  };

  const onContinue = async () => {
    setContinuing(true);
    try {
      const { user } = await signInWithEmailLink(keyHash ?? '', keyType === 'magiclink' ? 'magiclink' : 'signup');
      if (user) {
        setUser(user);
        setIsLoggedIn(true);
      }
    } catch {
      setLinkError('That sign-in link has expired or was already used. We can email you a new one.');
    } finally {
      dropKey();
      setContinuing(false);
    }
  };

  // No token: the claim screen already explains a broken link.
  if (!token) return <ClaimPlayer />;

  if (userLoading || invite.isLoading || (isLoggedIn && memberLoading)) {
    return <Shell><JoinStatusCard title="One sec…" message="Loading your invite." /></Shell>;
  }

  if (!isLoggedIn) {
    const d = invite.data;
    if (!d?.isValid) {
      return (
        <Shell>
          <JoinStatusCard
            title="This invite can't be used"
            message={`${d?.errorMessage ?? 'We could not load this invite.'} Ask your captain to send a new one.`}
          />
        </Shell>
      );
    }
    const greeting = d.firstName ? `Hi ${d.firstName}!` : 'Welcome!';
    // No team: an invite to the organization (onboarding 2.5).
    const invitedLine = !d.teamName && d.organizationName
      ? `${d.captainName ?? 'Your league operator'} invited you to play with ${d.organizationName} on Rack'em Leagues.`
      : `${d.captainName ?? 'Your captain'} invited you to ${d.teamName ?? 'their team'} on Rack'em Leagues.`;
    if (keyHash && keyType && !linkError) {
      return (
        <Shell>
          <InviteLanding
            invite={d}
            token={token}
            keyHash={keyHash}
            keyType={keyType === 'magiclink' ? 'magiclink' : 'signup'}
            onAccept={onContinue}
            accepting={continuing}
          />
        </Shell>
      );
    }
    return (
      <Shell>
        <InlineEmailSignIn
          title={greeting}
          subtitle={linkError || invitedLine}
          returnPath={claimPath}
          initialEmail={d.email ?? undefined}
        />
      </Shell>
    );
  }

  // Signed in, no profile yet: names start as the placeholder's.
  if (!member) {
    return (
      <CompleteProfileForm
        redirectTo={claimPath}
        initialFirstName={invite.data?.firstName ?? undefined}
        initialLastName={invite.data?.lastName ?? undefined}
      />
    );
  }

  return <ClaimPlayer />;
};
