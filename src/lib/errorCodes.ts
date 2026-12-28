/**
 * @fileoverview Error codes shown on error messages (Ed 2026-12-22).
 *
 * When something fails, the error message shows a short code like "INV-03"
 * and a Copy button. A player who needs help pastes that to us; we look the
 * code up here and go straight to the place in the code that showed it.
 *
 * Rules (src/__tests__/unit/errorCodes.test.ts enforces them):
 * - Each code is used at exactly ONE place in the app (search for it).
 * - Each code used in the app is listed here.
 * - Codes are never reused: if a place is deleted, retire its code with a note.
 * - Prefix = area (INV = invites); add new areas as places get codes.
 *
 * Each note says what failed and what to check first.
 */

export const ERROR_CODES = {
  // Invites (InvitePlayerModal, CreatePlaceholderModal)
  'INV-01': 'Saving the email on a placeholder failed (members update). Check the detail: permissions or a bad address.',
  'INV-02': 'Something unexpected broke while saving the email on a placeholder. The detail has the thrown error.',
  'INV-03': 'The send-invite function could not be reached or refused the call. Check it is deployed and the caller is signed in.',
  'INV-04': 'Invite saved, but the email did not go out (send-invite email_sent=false). Check the SMTP secrets / MXroute.',
  'INV-05': 'Something unexpected broke while sending an invite email. The detail has the thrown error.',
  'INV-06': 'Creating an invite without email (Invite Only) failed (invite_tokens insert). Check the detail.',
  'INV-07': 'Something unexpected broke during Invite Only. The detail has the thrown error.',
  'INV-08': 'A new player was added with an email, but the invite email did not go out. Check send-invite / SMTP.',
  'INV-09': 'Creating a placeholder player failed. Check the detail (permissions, missing name/city).',

  // Schedule (Change Start Date: utils/applySeasonStartChange.ts)
  'SCH-01': 'Change Start Date could not load the season\'s weeks (season_weeks select). Nothing was changed. Check the detail.',
  'SCH-02': 'The change_season_start_date database function failed; it rolled back, nothing was changed. The detail names the step (step=...) and the Postgres error.',
} as const;

/** A known error code. */
export type ErrorCode = keyof typeof ERROR_CODES;
