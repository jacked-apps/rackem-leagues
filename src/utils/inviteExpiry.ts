/**
 * @fileoverview When a pending invite is about to run out (onboarding 3.2, Ed
 * 2026-12-22): invites last 7 days, and the badge used to read "Invited" right
 * up to the day it read "Expired". Inside the last two days it now says so,
 * so the captain knows to tap Resend (which restarts the 7 days).
 */

const HOUR = 3_600_000;

/** How close to expiry an invite starts showing a warning. */
export const EXPIRING_SOON_HOURS = 48;

/**
 * The words for an invite that runs out soon, or null when it isn't close.
 *
 * @param expiresAt - The invite's expires_at (ISO), or null
 * @param now - The current time
 * @returns "Expires in 2 days" (24-48 hours left), "Expires in under a day"
 *   (under 24), or null (more than 48 hours, already expired, or no date)
 *
 * @example
 * expiringSoonLabel('2026-12-24T12:00:00Z', new Date('2026-12-23T00:00:00Z')) // "Expires in 2 days"
 */
export function expiringSoonLabel(expiresAt: string | null, now: Date): string | null {
  if (!expiresAt) return null;
  const left = new Date(expiresAt).getTime() - now.getTime();
  if (left <= 0 || left > EXPIRING_SOON_HOURS * HOUR) return null;
  return left < 24 * HOUR ? 'Expires in under a day' : 'Expires in 2 days';
}
