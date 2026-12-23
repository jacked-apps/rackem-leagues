/**
 * @fileoverview Finds or makes the invite token that send-invite emails,
 * kept apart from the function so it can be tested against a real database.
 *
 * A placeholder can already have a pending token before anyone presses Email:
 * saving a placeholder's email address makes one automatically (a database
 * trigger), and that one has no team or inviter. So when a pending token is
 * reused, it is brought up to date with the invite being sent now:
 *  - team and inviter, so the claim page says "Diego invited you to Pocket
 *    Pounderz" rather than "invited you to their team";
 *  - a fresh 7-day expiry, so the email's "expires in 7 days" is true and a
 *    re-send of an old invite doesn't email a link that has already run out.
 *
 * Folders starting with `_` are shared code, not deployed as functions.
 */

/** How long an invite stays usable, matching the email's wording. */
export const INVITE_LIFETIME_DAYS = 7;

/** What send-invite knows about the invite it is sending. */
export interface InviteTokenRequest {
  memberId: string;
  email: string;
  /** Null for an invite from outside a team (onboarding 2.5): it invites to the organization. */
  teamId: string | null;
  invitedByMemberId: string;
}

/** The token to put in the link, or why there isn't one. */
export type InviteTokenResult = { token: string; reused: boolean } | { error: string };

/**
 * Minimal shape of the supabase-js client this needs. Typed here (not
 * imported) because the edge function loads supabase-js from esm.sh while
 * the tests load it from node_modules.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- two different supabase-js builds share this; see above
type Client = { from: (table: string) => any };

/**
 * Reuse the placeholder's pending invite for this email (updated as above), or
 * make a new one.
 *
 * @param client - a client allowed to read and write invite_tokens (the
 *   service-role client in the edge function).
 * @param req - who is invited, at which email, to which team, by whom.
 * @param now - the current time (tests pass a fixed one).
 * @returns the token, or an error message for send-invite to return.
 */
export async function ensureInviteToken(
  client: Client,
  req: InviteTokenRequest,
  now: Date = new Date(),
): Promise<InviteTokenResult> {
  const email = req.email.toLowerCase();
  const expiresAt = new Date(now.getTime() + INVITE_LIFETIME_DAYS * 86_400_000).toISOString();
  const current = { team_id: req.teamId, invited_by_member_id: req.invitedByMemberId, expires_at: expiresAt };

  // Returns a list: if two pending tokens somehow exist, both are refreshed
  // and the first is used, rather than failing.
  const { data: reused, error: reuseError } = await client
    .from("invite_tokens")
    .update(current)
    .eq("member_id", req.memberId)
    .eq("email", email)
    .eq("status", "pending")
    .select("token");
  if (reuseError) return { error: reuseError.message };
  if (reused?.[0]?.token) return { token: reused[0].token, reused: true };

  const { data: created, error: insertError } = await client
    .from("invite_tokens")
    .insert({ member_id: req.memberId, email, status: "pending", ...current })
    .select("token")
    .single();
  if (insertError || !created) return { error: insertError?.message ?? "unknown" };
  return { token: created.token, reused: false };
}
