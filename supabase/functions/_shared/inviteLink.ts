/**
 * @fileoverview The link in an invite email (send-invite), kept apart from the
 * function so it can be unit-tested.
 *
 * Onboarding overhaul 2.1 (Ed 2026-12-22): the invite button signs the player
 * in with one tap. The link carries a Supabase one-time sign-in key (the
 * hashed token from `auth.admin.generateLink`). It opens OUR claim page, which
 * only uses the key when the person presses Continue: email virus-scanners
 * open links on their own, and a one-time key used by a scanner is gone.
 *
 * Because the link carries a sign-in key, it must only ever point at our own
 * sites. The address comes from the caller's request, so it is checked
 * against ALLOWED_HOSTS; otherwise a signed-in user could send someone an
 * invite whose button leads to their own site and collect that person's key.
 *
 * Folders starting with `_` are shared code, not deployed as functions.
 */

/** Sites an invite link may point at. */
export const ALLOWED_HOSTS = ["rackemleagues.com", "www.rackemleagues.com", "staging.rackemleagues.com", "localhost", "127.0.0.1"];

/** The one-tap sign-in part of an invite link. */
export interface InviteSignIn {
  /** Supabase hashed token, used once with verifyOtp. */
  tokenHash: string;
  /** 'signup' when generateLink just created the account; 'magiclink' for an existing one. */
  type: "signup" | "magiclink";
}

/**
 * Whether `baseUrl` is one of our sites (https, or http only for local dev).
 *
 * @param baseUrl - The site address the caller sent, e.g. window.location.origin
 */
export function isAllowedBaseUrl(baseUrl: string): boolean {
  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    return false;
  }
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) return false;
  return ALLOWED_HOSTS.includes(url.hostname);
}

/**
 * Read the sign-in part from a generateLink result's `properties`.
 *
 * @param props - `data.properties` from auth.admin.generateLink
 * @returns The sign-in part, or null if there's no usable key
 */
export function signInFromGeneratedLink(
  props: { hashed_token?: string | null; verification_type?: string | null } | null | undefined,
): InviteSignIn | null {
  const tokenHash = props?.hashed_token;
  const vt = props?.verification_type;
  if (!tokenHash || (vt !== "signup" && vt !== "magiclink")) return null;
  return { tokenHash, type: vt };
}

/**
 * Build the invite link: our claim page for this placeholder and invite, plus
 * the one-tap sign-in when we have one.
 *
 * @param baseUrl - One of our sites (checked by the caller with isAllowedBaseUrl)
 * @param memberId - The placeholder being claimed
 * @param token - The invite token
 * @param signIn - The one-tap sign-in part, if generateLink worked
 * @returns e.g. https://rackemleagues.com/claim-player?claim=…&token=…&th=…&tt=signup
 */
export function buildInviteLink(baseUrl: string, memberId: string, token: string, signIn: InviteSignIn | null): string {
  const url = new URL("/claim-player", baseUrl);
  url.searchParams.set("claim", memberId);
  url.searchParams.set("token", token);
  if (signIn) {
    url.searchParams.set("th", signIn.tokenHash);
    url.searchParams.set("tt", signIn.type);
  }
  return url.toString();
}
