/**
 * @fileoverview The page an invite email's button opens, before sign-in (Ed
 * 2026-12-23). It has to be a tap, not automatic, so email virus-scanners that
 * open links can't use up the one-time key. Ed: "if I need to take this step
 * we might as well make use of it." So it shows the whole invite and asks:
 *  - Accept and join: signs in with the key, then the profile form / Join.
 *  - This isn't me: declines without signing anyone in on this device (the
 *    key proves they own the email; see declineInviteFromEmail), and the
 *    sender sees Declined.
 */
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { InviteSummary } from '@/api/queries/inviteDetails';
import { declineInviteFromEmail, DeclineError } from '@/api/mutations/declineInviteFromEmail';
import { JoinStatusCard } from '@/onboarding/components/JoinStatusCard';
import { confirmSentence, inviteSentence } from './inviteWords';

interface InviteLandingProps {
  invite: InviteSummary;
  token: string;
  keyHash: string;
  keyType: 'signup' | 'magiclink';
  /** Accept: sign in with the key (the page moves on). */
  onAccept: () => void;
  accepting: boolean;
}

/** The whole invite, with Accept and join / This isn't me. */
export function InviteLanding({ invite, token, keyHash, keyType, onAccept, accepting }: InviteLandingProps) {
  const [declining, setDeclining] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [error, setError] = useState('');

  const decline = async () => {
    setDeclining(true);
    setError('');
    try {
      await declineInviteFromEmail({ token, keyHash, keyType });
      setDeclined(true);
    } catch (err) {
      setError(err instanceof DeclineError ? err.message : 'Could not decline the invite. Please try again.');
    } finally {
      setDeclining(false);
    }
  };

  if (declined) {
    return (
      <JoinStatusCard
        title="Thanks for letting us know"
        message={`We've told ${invite.captainName ?? 'the sender'} this invite reached the wrong person. You can close this page.`}
      />
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{invite.firstName ? `Hi ${invite.firstName}!` : 'Welcome!'}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p>{inviteSentence(invite)}</p>
        <p className="text-sm text-muted-foreground">{confirmSentence(invite)}</p>
        {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
        <div className="flex flex-col gap-2">
          <Button className="w-full" isLoading={accepting} loadingText="Signing you in..." disabled={declining} onClick={onAccept}>
            Accept and join
          </Button>
          <Button variant="outline" className="w-full" isLoading={declining} loadingText="Declining..." disabled={accepting} onClick={decline}>
            This isn&apos;t me
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
