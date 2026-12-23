/**
 * @fileoverview Shared types for the Claim Player flow.
 *
 * Extracted from `ClaimPlayer` so the page and the terminal-status screens
 * (`ClaimStatusScreen`) share one set of definitions.
 */

/** State machine for the claim process. */
export type ClaimState =
  | 'loading'
  | 'not_authenticated'
  | 'valid'
  | 'expired'
  | 'invalid'
  | 'already_claimed'
  | 'success'
  | 'rejected'
  | 'error';

/** A valid invite's details, from get_invite_details() when is_valid is true. */
export interface InviteDetails {
  member_id: string;
  placeholder_first_name: string;
  placeholder_last_name: string;
  /** Null for an invite sent from outside a team (onboarding 2.5). */
  team_name: string | null;
  captain_name: string | null;
  expires_at: string;
  /** The organization; named when there's no team to show. */
  organization_name: string | null;
}

/** Team info for displaying all teams the PP belongs to. */
export interface TeamInfo {
  team_id: string;
  team_name: string;
}

/** Extended placeholder context shown on the confirmation screen — lets the
 * invited user recognize (or reject) the record before any merge fires. */
export interface PlaceholderExtras {
  nickname: string | null;
  hasPlayed: boolean;
  handicap3v3: number | null;
  handicap5v5: number | null;
}

/** Per-account totals returned by the claim Edge Function on success. */
export interface MergeStats {
  teamsJoined: number;
  gamesTransferred: number;
  lineupsTransferred: number;
}
