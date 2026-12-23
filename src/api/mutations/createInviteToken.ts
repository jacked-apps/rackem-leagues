/**
 * @fileoverview "Invite Only" in the invite window: make a pending invite
 * without emailing it, so the sender can share the player's personal link
 * themselves. Moved out of InvitePlayerModal so it can be tested against the
 * real database.
 *
 * Onboarding 2.5 (Ed 2026-12-22): the team is optional. With no team the
 * invite is to the player's organization (accepting puts them in its Player
 * Pool; see claim-placeholder).
 */
import { supabase } from '@/supabaseClient';

/** Who is invited, at which email, from which team (if any), by whom. */
export interface CreateInviteTokenParams {
  memberId: string;
  email: string;
  /** Null/absent: an invite to the organization, not a team. */
  teamId?: string | null;
  invitedByMemberId: string;
}

/** The new invite's token, or the database error (code 23505 = one already exists). */
export type CreateInviteTokenResult =
  | { token: string }
  | { error: { code?: string; message: string } };

/**
 * Create a pending invite (no email sent).
 *
 * @returns the token, or the error for the window to explain.
 */
export async function createInviteToken(p: CreateInviteTokenParams): Promise<CreateInviteTokenResult> {
  const { data, error } = await supabase
    .from('invite_tokens')
    .insert({
      member_id: p.memberId,
      email: p.email.trim().toLowerCase(),
      team_id: p.teamId ?? null,
      invited_by_member_id: p.invitedByMemberId,
      status: 'pending',
    })
    .select('token')
    .single();
  if (error || !data) return { error: { code: error?.code, message: error?.message ?? 'No invite came back' } };
  return { token: data.token };
}
