/**
 * @fileoverview Inline sign-in step for the team-join flow.
 *
 * A brand-new joiner taps a shared team link and needs to sign in WITHOUT
 * leaving the join context. This wraps the shared in-page email-code sign-in
 * (`InlineEmailSignIn`): the team name stays on screen the whole time and the
 * join intent never leaves React state. On success the team's join view is
 * invalidated so the page re-reads and advances (profile form → Join).
 *
 * See docs/plans/2026-05-29-001-feat-onboarding-cascade-plan.md (Unit 3).
 */

import React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { InlineEmailSignIn } from '@/login/InlineEmailSignIn';
import { queryKeys } from '@/api/queryKeys';

interface JoinSignInStepProps {
  /** The team join token (for the "more options" return path + cache key). */
  token: string;
  /** Team name shown in the card title. */
  teamName: string;
  /** League name shown under the title, when known. */
  leagueName: string | null;
}

export const JoinSignInStep: React.FC<JoinSignInStepProps> = ({ token, teamName, leagueName }) => {
  const queryClient = useQueryClient();
  return (
    <InlineEmailSignIn
      title={`Join ${teamName}`}
      subtitle={leagueName}
      returnPath={`/join/${token}`}
      // Re-read the join view with the now-authenticated session so the page
      // can advance (its viewer_request_status / member checks update).
      onSignedIn={() => queryClient.invalidateQueries({ queryKey: queryKeys.teamJoin.view(token) })}
    />
  );
};
