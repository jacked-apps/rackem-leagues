/**
 * @fileoverview The in-app scanner opens only Rack'em Leagues links
 * (Ed 2026-12-27): ours open in the app, another copy of the site opens
 * there, anything else is refused.
 */
import { describe, it, expect } from 'vitest';
import { scannedLink } from './scannedLink';

const HERE = 'https://staging.rackemleagues.com';

describe('scannedLink', () => {
  it("a team's QR on this site opens in the app", () => {
    expect(scannedLink('https://staging.rackemleagues.com/join/abc?x=1#y', HERE))
      .toEqual({ kind: 'here', path: '/join/abc?x=1#y' });
  });

  it('a code from the live site, scanned on staging, opens the live site', () => {
    expect(scannedLink('https://rackemleagues.com/join/abc', HERE))
      .toEqual({ kind: 'other-site', url: 'https://rackemleagues.com/join/abc' });
  });

  it('anything else is refused', () => {
    expect(scannedLink('https://evil.example/join/abc', HERE).kind).toBe('not-ours');
    expect(scannedLink('https://rackemleagues.com.evil.example/join/abc', HERE).kind).toBe('not-ours');
    expect(scannedLink('http://rackemleagues.com/join/abc', HERE).kind).toBe('not-ours');
    expect(scannedLink('javascript:alert(1)', HERE).kind).toBe('not-ours');
    expect(scannedLink('just some text', HERE).kind).toBe('not-ours');
  });
});
