/**
 * @fileoverview "This isn't me" on the invite landing page (Ed 2026-12-23).
 *
 * The page an invite email opens carries the email's one-time sign-in key.
 * Someone who got the invite by mistake should be able to say so without
 * being signed in on their device, and without anyone else being able to
 * decline on their behalf (a forwarded or shared invite link has no key).
 *
 * So: use the key on a throwaway client (proves they own the invited
 * address), decline as that address (`reject_invite_as_me` checks the email
 * matches), then end the throwaway session. The device stays signed out.
 */
import { oneOffAuthClient } from '@/lib/oneOffAuthClient';

/** Why a decline didn't go through, in words the page shows. */
export class DeclineError extends Error {}

const WORDS: Record<string, string> = {
  not_pending: 'This invite was already used, cancelled or declined.',
  wrong_email: 'This invite was sent to a different email address.',
  not_found: 'We could not find this invite.',
};

/**
 * Decline an invite as the owner of its email address.
 *
 * @param input - The invite token, and the email's one-time key and its type
 * @throws DeclineError with words for the page
 */
export async function declineInviteFromEmail(input: {
  token: string;
  keyHash: string;
  keyType: 'signup' | 'magiclink';
}): Promise<void> {
  const client = oneOffAuthClient();
  const { error: keyError } = await client.auth.verifyOtp({ token_hash: input.keyHash, type: input.keyType });
  if (keyError) throw new DeclineError('This link has expired or was already used, so we could not check it was you.');
  try {
    const { data, error } = await client.rpc('reject_invite_as_me', { p_token: input.token });
    if (error) throw new DeclineError('Could not decline the invite. Please try again.');
    const result = data as unknown as { ok: boolean; reason: string };
    if (!result.ok) throw new DeclineError(WORDS[result.reason] ?? 'Could not decline the invite. Please try again.');
  } finally {
    // End the throwaway session on the server too (best effort).
    await client.auth.signOut({ scope: 'local' }).catch(() => undefined);
  }
}
