/**
 * @fileoverview Turns a scanned QR's text into "which kind of code, which one"
 * (Ed 2026-12-29). The only place that understands our QR links, so nothing
 * else has to parse them.
 *
 * Every code is one of our links; its path says its kind:
 *   /join/<token>             team         (ask to join)
 *   /pool/join/<token>        organization (join its Player Pool)
 *   /brackets/join/<token>    tournament   (sign up)
 *   /rooms/join/<token>       room         (take a seat)
 *   /player-code/<code>       player       (a player showing their code)
 *   /claim-player?token=...   player       (a placeholder's claim invite)
 *   anything else of ours     website      (open the app there)
 *
 * Only https links to rackemleagues.com (or this very site, for local dev)
 * count; anything else is not ours and is never opened.
 */
import type { CodeKind } from '@/components/qr';

/** A code we recognise. */
export interface ReadCode {
  kind: CodeKind;
  /** The token / code in it ('' for the website). */
  key: string;
  /** The in-app path, e.g. "/join/abc". */
  path: string;
  /** Set when the code belongs to another copy of the site (live vs staging). */
  otherSiteUrl?: string;
}

/** Path pattern → kind. First match wins. */
const PATTERNS: [RegExp, CodeKind][] = [
  [/^\/pool\/join\/([^/]+)\/?$/, 'organization'],
  [/^\/brackets\/join\/([^/]+)\/?$/, 'tournament'],
  [/^\/rooms\/join\/([^/]+)\/?$/, 'room'],
  [/^\/join\/([^/]+)\/?$/, 'team'],
  [/^\/player-code\/([^/]+)\/?$/, 'player'],
];

/** Is this link one of ours? (https rackemleagues.com, or this site.) */
function isOurs(url: URL, origin: string): boolean {
  if (url.origin === origin) return true;
  const host = url.hostname.toLowerCase();
  return url.protocol === 'https:' && (host === 'rackemleagues.com' || host.endsWith('.rackemleagues.com'));
}

/** Which kind of code a link is, and its key. */
function classify(url: URL): Pick<ReadCode, 'kind' | 'key'> {
  for (const [re, kind] of PATTERNS) {
    const m = url.pathname.match(re);
    if (m) return { kind, key: decodeURIComponent(m[1]) };
  }
  if (url.pathname === '/claim-player' && url.searchParams.get('token')) {
    return { kind: 'player', key: url.searchParams.get('token')! };
  }
  return { kind: 'website', key: '' };
}

/**
 * Read a scanned QR.
 * @param text What the camera read.
 * @param origin This site's origin (window.location.origin).
 * @returns The code, or null when it isn't one of ours.
 * @example readCode('https://rackemleagues.com/join/abc', origin) // { kind: 'team', key: 'abc', path: '/join/abc', ... }
 */
export function readCode(text: string, origin: string): ReadCode | null {
  let url: URL;
  try {
    url = new URL(text.trim());
  } catch {
    return null;
  }
  if ((url.protocol !== 'https:' && url.protocol !== 'http:') || !isOurs(url, origin)) return null;
  const path = `${url.pathname}${url.search}${url.hash}`;
  return {
    ...classify(url),
    path,
    ...(url.origin === origin ? {} : { otherSiteUrl: url.href }),
  };
}
