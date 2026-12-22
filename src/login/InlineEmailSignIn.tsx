/**
 * @fileoverview Sign in without leaving the page: an email box, then the
 * emailed code, all inside one card. For flows that must keep their context on
 * screen while a new person signs in (a team's join link, an organization's
 * Player Pool page). Passwordless sign-in is an in-page code, so nothing
 * bounces out to email and back.
 *
 * Google / password sign-in stay on /login, reachable through "More sign-in
 * options", which carries `returnPath` so it comes back here.
 *
 * Used by src/onboarding/components/JoinSignInStep.tsx and
 * src/playerPool/PoolPage.tsx.
 */

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { requestEmailCode } from '@/login/passwordlessAuth';
import { EmailCodeStep } from '@/login/EmailCodeStep';
import { InfoButton } from '@/components/InfoButton';
import { useUser } from '@/context/useUser';
import type { Session, User } from '@supabase/supabase-js';

interface InlineEmailSignInProps {
  /** Card title, e.g. "Join Sharks". */
  title: string;
  /** Optional line under the title (league name, city...). */
  subtitle?: string | null;
  /** Where "More sign-in options" and the email's "Sign me in" button come back to. */
  returnPath: string;
  /** Called once signed in, e.g. to refetch the page's data as the new user. */
  onSignedIn?: () => void;
  /** Email to start with, when the page already knows it (an invite). Still editable. */
  initialEmail?: string;
}

/** Email → code sign-in card. */
export const InlineEmailSignIn: React.FC<InlineEmailSignInProps> = ({ title, subtitle, returnPath, onSignedIn, initialEmail }) => {
  const { setUser, setIsLoggedIn } = useUser();
  const [email, setEmail] = useState(initialEmail ?? '');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const sendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setError('');
    try {
      await requestEmailCode(email, returnPath);
      setStep('code');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send a code.');
    } finally {
      setSending(false);
    }
  };

  const onAuthenticated = (result: { user: User | null; session: Session | null }) => {
    if (result.user) {
      setUser(result.user);
      setIsLoggedIn(true);
    }
    onSignedIn?.();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </CardHeader>
      <CardContent>
        {step === 'code' ? (
          <EmailCodeStep email={email} onBack={() => setStep('email')} onAuthenticated={onAuthenticated} returnPath={returnPath} />
        ) : (
          <>
            {/* Ed, 2026-12-08: say plainly that this IS registration, just quick,
                so a new person isn't wondering "do I need an account first?" */}
            <div className="mb-4 flex items-center gap-1 text-sm text-muted-foreground">
              <p>New here? Enter your email for our quick registration.</p>
              <InfoButton title="Quick registration" size="sm">
                <ol className="list-decimal space-y-1 pl-4">
                  <li>We email you a code. No password needed.</li>
                  <li>Type the code in here.</li>
                  <li>Fill in a few details: your name, city and state.</li>
                  <li>We sign you in and bring you right back here.</li>
                </ol>
                <p className="mt-2">Already registered? The same box signs you in.</p>
              </InfoButton>
            </div>
            <form onSubmit={sendCode}>
              <div className="mb-4">
                <Label htmlFor="inline-signin-email">Email</Label>
                <Input
                  id="inline-signin-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
              <Button type="submit" loadingText="Sending code..." isLoading={sending} disabled={sending}>
                Email me a code
              </Button>
            </form>
            {error && <p className="mt-3 text-sm text-center text-destructive">{error}</p>}
            <div className="mt-4 text-center">
              <Button asChild variant="link">
                <Link to={`/login?redirect=${encodeURIComponent(returnPath)}`}>More sign-in options</Link>
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};
