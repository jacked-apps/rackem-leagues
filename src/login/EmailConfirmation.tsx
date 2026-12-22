/**
 * @fileoverview /confirm: where the buttons in our sign-in emails land.
 *
 * Two emails link here, both carrying a one-time key (`token`, Supabase's
 * hashed token):
 *  - the welcome email a brand-new account gets (`type=signup`);
 *  - the everyday sign-in email (`type=magiclink`, onboarding 2.1c, Ed
 *    2026-12-22): the code to type, or this button on the device you read
 *    email on. Code and button are the same key, so using one uses up both.
 *
 * The key is only used when the person taps **Continue**, not when the page
 * loads: email virus-scanners open links by themselves, and a one-time key a
 * scanner opened is gone. (Before 2026-12-22 this page signed in on load.)
 *
 * `next` is where to go afterwards: the full address Supabase put in the
 * email (the page the person asked for the code on). Only this site counts;
 * anything else, or nothing, goes to My Teams.
 */
import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useUser } from '../context/useUser';
import { LoginCard } from './LoginCard';
import { signInWithEmailLink } from './passwordlessAuth';
import { pathFromEmailRedirect } from './redirect';

/** Link types this page accepts; anything else is a broken link. */
const LINK_TYPES = ['signup', 'magiclink'] as const;
type LinkType = (typeof LINK_TYPES)[number];

export const EmailConfirmation: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setUser, setIsLoggedIn } = useUser();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const token = searchParams.get('token');
  const rawType = searchParams.get('type');
  const type = LINK_TYPES.find((t) => t === rawType) as LinkType | undefined;
  const destination = pathFromEmailRedirect(searchParams.get('next'), window.location.origin) ?? '/my-teams';

  const handleContinue = async () => {
    if (!token || !type) return;
    setBusy(true);
    try {
      const { user } = await signInWithEmailLink(token, type);
      if (user) {
        setUser(user);
        setIsLoggedIn(true);
      }
      navigate(destination, { replace: true });
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  // A fresh sign-in, keeping where they were headed.
  const signInAgain = `/login?redirect=${encodeURIComponent(destination)}`;

  if (!token || !type || failed) {
    return (
      <LoginCard title="This link can't be used" description="Sign-in links work once, for 1 hour.">
        <p className="mb-4 text-center text-sm text-muted-foreground">
          {failed
            ? 'That sign-in link has expired or was already used.'
            : "This link is incomplete. Try the button in the email again, or sign in here."}
        </p>
        <Button asChild className="w-full" loadingText="none">
          <Link to={signInAgain}>Email me a new code</Link>
        </Button>
      </LoginCard>
    );
  }

  return (
    <LoginCard
      title={type === 'signup' ? "Welcome to Rack'em" : "Sign in to Rack'em"}
      description="Tap Continue to finish signing in on this device."
    >
      <Button className="w-full" onClick={handleContinue} isLoading={busy} loadingText="Signing in...">
        Continue
      </Button>
    </LoginCard>
  );
};
