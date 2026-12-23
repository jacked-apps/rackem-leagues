/**
 * @fileoverview sendInviteEmail: calls the `send-invite` edge function, which
 * saves an invite link for a player and emails it to them through our own
 * mailbox (MXroute).
 *
 * The function answers 200 even when the email itself didn't go out: the
 * invite link is still saved, and it reports `email_sent: false`. Callers must
 * read that, or a failed email looks like a sent one. (Before this file, the
 * invite screen ignored it and always said "Invite sent".)
 */

import { ONE_TAP_INVITES_ENABLED } from '@/config/featureFlags';
import { supabase } from '@/supabaseClient';

/** What the invite screen sends to `send-invite`. */
export interface SendInviteParams {
  memberId: string;
  email: string;
  teamId?: string;
  invitedByMemberId?: string;
  /** Absent for an invite from outside a team: it invites to the organization. */
  teamName?: string;
  /** The sender's name (captain, or operator for an organization invite). */
  captainName: string;
  /** Where the link in the email points (this site's address). */
  baseUrl: string;
}

/**
 * The outcome the invite screen shows:
 * - `sent`: the email went out.
 * - `saved-not-sent`: the invite link was saved but the email failed, so the
 *   operator should share the link another way.
 * - `failed`: nothing was saved.
 */
export type SendInviteOutcome = 'sent' | 'saved-not-sent' | 'failed';

/**
 * Save an invite and email it.
 *
 * @param params - Who to invite, and the names shown in the email
 * @returns What happened, so the screen can say so honestly
 */
export async function sendInviteEmail(params: SendInviteParams): Promise<SendInviteOutcome> {
  // oneTap: put a one-time sign-in in the email's button (gated, see featureFlags).
  const { data, error } = await supabase.functions.invoke('send-invite', {
    body: { ...params, oneTap: ONE_TAP_INVITES_ENABLED },
  });
  if (error) return 'failed';
  return (data as { email_sent?: boolean } | null)?.email_sent === true ? 'sent' : 'saved-not-sent';
}
