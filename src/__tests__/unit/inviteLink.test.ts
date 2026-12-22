/**
 * @fileoverview The invite email's link (supabase/functions/_shared/inviteLink.ts).
 * It carries a one-time sign-in key, so it must only point at our own sites;
 * and it opens the claim page with the invite plus the key.
 */

import { describe, it, expect } from 'vitest';
import {
  buildInviteLink,
  isAllowedBaseUrl,
  signInFromGeneratedLink,
} from '../../../supabase/functions/_shared/inviteLink';

describe('isAllowedBaseUrl', () => {
  it.each(['https://rackemleagues.com', 'https://staging.rackemleagues.com', 'http://localhost:5173', 'http://127.0.0.1:5173'])(
    'allows our site %s',
    (u) => expect(isAllowedBaseUrl(u)).toBe(true),
  );

  it.each([
    'https://evil.example',
    'https://rackemleagues.com.evil.example',
    'http://rackemleagues.com', // our domain, but not https
    'javascript:alert(1)',
    'not a url',
  ])('refuses %s', (u) => expect(isAllowedBaseUrl(u)).toBe(false));
});

describe('signInFromGeneratedLink', () => {
  it('a new account gives a signup key; an existing one a magiclink key', () => {
    expect(signInFromGeneratedLink({ hashed_token: 'h1', verification_type: 'signup' })).toEqual({ tokenHash: 'h1', type: 'signup' });
    expect(signInFromGeneratedLink({ hashed_token: 'h2', verification_type: 'magiclink' })).toEqual({ tokenHash: 'h2', type: 'magiclink' });
  });

  it('no key, or an unexpected type, means no one-tap sign-in', () => {
    expect(signInFromGeneratedLink(undefined)).toBeNull();
    expect(signInFromGeneratedLink({ hashed_token: null, verification_type: 'signup' })).toBeNull();
    expect(signInFromGeneratedLink({ hashed_token: 'h', verification_type: 'recovery' })).toBeNull();
  });
});

describe('buildInviteLink', () => {
  it('opens the claim page with the invite and the one-tap key', () => {
    const link = new URL(buildInviteLink('https://staging.rackemleagues.com', 'm1', 't1', { tokenHash: 'h1', type: 'signup' }));
    expect(link.origin + link.pathname).toBe('https://staging.rackemleagues.com/claim-player');
    expect(Object.fromEntries(link.searchParams)).toEqual({ claim: 'm1', token: 't1', th: 'h1', tt: 'signup' });
  });

  it('without a key it still opens the claim page for the invite', () => {
    const link = new URL(buildInviteLink('http://localhost:5173/', 'm1', 't1', null));
    expect(link.pathname).toBe('/claim-player');
    expect(Object.fromEntries(link.searchParams)).toEqual({ claim: 'm1', token: 't1' });
  });
});
