/**
 * @fileoverview What to do with a scanned QR code (Ed 2026-12-27).
 *
 * The in-app scanner reads any QR. Our own codes (a team's QR code, an organization's QR code,
 * and later rooms and tournaments) are links to this site, so we open them in
 * the app. A Rack'em Leagues link for a different copy of the site (a
 * production code scanned on staging) opens there. Anything else is refused,
 * so a random code can't send a player off to some other website.
 */

export type ScannedLink =
  | { kind: 'here'; path: string }
  | { kind: 'other-site'; url: string }
  | { kind: 'not-ours' };

/**
 * Sort a scanned code's text.
 *
 * @param text - What the scanner read
 * @param origin - This site's origin, e.g. "https://staging.rackemleagues.com"
 */
export function scannedLink(text: string, origin: string): ScannedLink {
  let url: URL;
  try {
    url = new URL(text.trim());
  } catch {
    return { kind: 'not-ours' };
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return { kind: 'not-ours' };
  if (url.origin === origin) return { kind: 'here', path: `${url.pathname}${url.search}${url.hash}` };
  const host = url.hostname.toLowerCase();
  if (url.protocol === 'https:' && (host === 'rackemleagues.com' || host.endsWith('.rackemleagues.com'))) {
    return { kind: 'other-site', url: url.href };
  }
  return { kind: 'not-ours' };
}
