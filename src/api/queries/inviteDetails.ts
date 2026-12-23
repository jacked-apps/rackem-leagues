/**
 * @fileoverview fetchInviteDetails: what an invite link's token says, readable
 * before sign-in (get_invite_details is granted to anon). The claim page's
 * front door uses it to greet the player by name and to send a fresh sign-in
 * to the address the invite went to (onboarding overhaul 2.1).
 */

import { supabase } from '@/supabaseClient';

/** A token's invite, or why it can't be used. */
export interface InviteSummary {
  isValid: boolean;
  /** Readable reason when not valid ("This invite has expired"...). */
  errorMessage: string | null;
  firstName: string | null;
  lastName: string | null;
  teamName: string | null;
  captainName: string | null;
  /** The address the invite was sent to. */
  email: string | null;
  /**
   * The organization (the team's, else the placeholder's own). An invite with
   * no team is to the organization (onboarding 2.5): the page names it.
   */
  organizationName: string | null;
  /**
   * The rest of the invite, for the landing page (Ed 2026-12-23): "out of
   * {venue} in {city, state}, for the upcoming {season}". Null for an invite
   * with no team.
   */
  nickname: string | null;
  venueName: string | null;
  venueCity: string | null;
  venueState: string | null;
  seasonName: string | null;
  leagueName: string | null;
}

/**
 * Look up an invite by its token.
 *
 * @param token - The invite token from the link
 * @returns The invite, or `isValid: false` with a reason (unknown token included)
 */
export async function fetchInviteDetails(token: string): Promise<InviteSummary> {
  const { data, error } = await supabase.rpc('get_invite_details', { p_token: token });
  if (error) throw new Error(error.message);
  const row = data?.[0];
  if (!row) {
    return {
      isValid: false, errorMessage: 'Invalid invite link', firstName: null, lastName: null, teamName: null,
      captainName: null, email: null, organizationName: null, nickname: null, venueName: null,
      venueCity: null, venueState: null, seasonName: null, leagueName: null,
    };
  }
  return {
    isValid: row.is_valid,
    errorMessage: row.error_message,
    firstName: row.placeholder_first_name,
    lastName: row.placeholder_last_name,
    teamName: row.team_name,
    captainName: row.captain_name,
    email: row.invite_email,
    organizationName: row.organization_name,
    nickname: row.placeholder_nickname,
    venueName: row.venue_name,
    venueCity: row.venue_city,
    venueState: row.venue_state,
    seasonName: row.season_name,
    leagueName: row.league_name,
  };
}
