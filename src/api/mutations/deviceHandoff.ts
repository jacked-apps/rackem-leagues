/**
 * @fileoverview Device Handoff (onboarding 3.3, Ed 2026-12-22): a player
 * makes their account on the captain's phone and takes over their placeholder.
 *
 * The bug this fixes: the sign-up used the app's own Supabase client. When a
 * project doesn't require email confirmation, `signUp` returns a session and
 * the client stores it, so the CAPTAIN was signed out and the new player
 * signed in on the captain's phone. The sign-up now runs on a separate
 * one-off client that keeps nothing (no stored session, no refresh), so the
 * captain's sign-in is never touched. The link to the placeholder still runs
 * as the captain, as before.
 */
import { oneOffAuthClient } from '@/lib/oneOffAuthClient';
import { supabase } from '@/supabaseClient';

/** Why a handoff didn't finish, in words the form shows as-is. */
export class HandoffError extends Error {}

/**
 * Make the player's account and connect it to their placeholder spot.
 *
 * @param input - The placeholder's members.id, and the player's email and password
 * @returns The new account's user id
 * @throws HandoffError with a message for the player (email taken, spot already claimed, ...)
 */
export async function createHandoffAccount(input: {
  playerId: string;
  email: string;
  password: string;
}): Promise<{ userId: string }> {
  const email = input.email.trim();
  const { data, error } = await oneOffAuthClient().auth.signUp({ email, password: input.password });
  if (error) {
    throw new HandoffError(/registered|exists/i.test(error.message)
      ? 'That email already has an account. Send them an invite instead, and they can sign in with it.'
      : error.message);
  }
  // With email confirmation on, Supabase answers a taken email with a stand-in
  // user that has no identities (so it doesn't reveal who has an account).
  if (!data.user || data.user.identities?.length === 0) {
    throw new HandoffError('That email already has an account. Send them an invite instead, and they can sign in with it.');
  }

  // Only a spot that's still a placeholder; `.select` tells us whether one was.
  const { data: linked, error: linkError } = await supabase
    .from('members')
    .update({ user_id: data.user.id, email })
    .eq('id', input.playerId)
    .is('user_id', null)
    .select('id');
  if (linkError) throw new HandoffError('Account created but not connected to the player. Contact support.');
  if (!linked?.length) {
    throw new HandoffError('Account created, but someone already claimed this player. Contact support.');
  }
  return { userId: data.user.id };
}
