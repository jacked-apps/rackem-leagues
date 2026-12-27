/**
 * @fileoverview Passwordless sign-in helpers (email one-time code).
 *
 * Thin wrappers around Supabase Auth's OTP API for the one-door sign-in flow:
 * the user enters an email, we send a code (6-10 digits, a project setting; NOT a magic link — the
 * code-vs-link choice is made by the email template, configured in the Supabase
 * project, not here), and they type it on the same screen.
 *
 * `signInWithOtp` create-or-finds the account (its `shouldCreateUser` option
 * defaults to `true`), so callers never branch on new-vs-returning — that's the
 * "one door" behaviour.
 *
 * These live in their own module (rather than inline in the screen) so the
 * send/verify behaviour is unit-testable and reusable, following the
 * `src/api/mutations` convention of throwing on failure.
 */
import { supabase } from '../supabaseClient';
import type { Session, User } from '@supabase/supabase-js';

/**
 * The team token in a join page path ("/join/<uuid>"), or null.
 *
 * @param path - A same-site path such as a sign-in return path
 * @returns The token, or null for any other page
 */
export function joinTokenFromPath(path: string | undefined): string | null {
  const m = path?.match(/^\/join\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:[/?#]|$)/i);
  return m ? m[1].toLowerCase() : null;
}

/**
 * Request a one-time sign-in code be emailed to `email`.
 *
 * Relies on the default `shouldCreateUser: true`, so a brand-new email creates
 * an account and an existing email logs in — the same call either way.
 *
 * The email also has a "Sign me in" button (onboarding 2.1c) that opens
 * /confirm (EmailConfirmation). `returnPath` rides along as Supabase's
 * redirect, so that button lands the player back where they asked for the
 * code (an invite, a join page). Supabase only keeps a redirect on its
 * allow-list; otherwise the button lands on the site's home.
 *
 * @param email - The address to send the code to.
 * @param returnPath - Where the email's button should land, e.g. '/join/abc'.
 * @throws Error if the email is blank or Supabase rejects the request.
 */
export async function requestEmailCode(email: string, returnPath?: string): Promise<void> {
  const trimmed = email.trim();
  if (!trimmed) {
    throw new Error('Please enter your email address.');
  }

  // Signing up from a team's join link? Put the link's token on the new
  // account, so the join request is filed when they finish their profile even
  // if the email's button lands them somewhere else (Ed 2026-12-27; see
  // migration *_join_link_follows_signup.sql). Supabase only stores `data` for
  // a NEW account; an existing one ignores it.
  const joinToken = joinTokenFromPath(returnPath);
  const { error } = await supabase.auth.signInWithOtp({
    email: trimmed,
    options: returnPath
      ? {
          emailRedirectTo: `${window.location.origin}${returnPath}`,
          ...(joinToken ? { data: { join_token: joinToken } } : {}),
        }
      : undefined,
  });
  if (error) {
    throw new Error(error.message);
  }
}

/**
 * Verify a typed one-time code and establish a session.
 *
 * Uses `type: 'email'` — the current type for email OTP login, NOT the legacy
 * `'signup'` type used by the email-confirmation *link* flow
 * (`EmailConfirmation.tsx`). On success Supabase's `onAuthStateChange` updates
 * the app's UserProvider automatically; the returned user/session is provided
 * for callers that also want to update context synchronously before navigating.
 *
 * @param email - The address the code was sent to.
 * @param token - The code the user typed (6-10 digits; a project setting).
 * @returns The authenticated user and session.
 * @throws Error if email/token are blank, or the code is wrong/expired.
 */
export async function verifyEmailCode(
  email: string,
  token: string,
): Promise<{ user: User | null; session: Session | null }> {
  const trimmedEmail = email.trim();
  const trimmedToken = token.trim();
  if (!trimmedEmail || !trimmedToken) {
    throw new Error('Enter the code we emailed you.');
  }

  const { data, error } = await supabase.auth.verifyOtp({
    email: trimmedEmail,
    token: trimmedToken,
    type: 'email',
  });
  if (error) {
    throw new Error(error.message);
  }

  return { user: data.user, session: data.session };
}

/**
 * Sign in with the one-time key from an invite email's link (onboarding
 * overhaul 2.1). The key is the `hashed_token` that send-invite got from
 * `auth.admin.generateLink`; it works once. The claim page only calls this
 * when the person presses Continue, so an email virus-scanner that opens the
 * link can't use it up.
 *
 * @param tokenHash - The `th` value from the link.
 * Also used by /confirm for the sign-in email's button (onboarding 2.1c).
 *
 * @param type - 'signup' (account just created) or 'magiclink'.
 * @returns The authenticated user and session.
 * @throws Error if the key is missing, already used or expired.
 */
export async function signInWithEmailLink(
  tokenHash: string,
  type: 'signup' | 'magiclink',
): Promise<{ user: User | null; session: Session | null }> {
  if (!tokenHash) throw new Error('This sign-in link is incomplete.');
  const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
  if (error) throw new Error(error.message);
  return { user: data.user, session: data.session };
}
