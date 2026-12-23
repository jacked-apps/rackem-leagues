/**
 * @fileoverview The rule (onboarding 3.2): an invite lasts 7 days; inside its
 * last 48 hours it warns, in words. More than 48 hours left, already past, or
 * no date: no warning (the badge's own "Invited" / "Expired" covers those).
 */

import { describe, it, expect } from 'vitest';
import { expiringSoonLabel } from './inviteExpiry';

const now = new Date('2026-12-23T12:00:00Z');
const inHours = (h: number) => new Date(now.getTime() + h * 3_600_000).toISOString();

describe('expiringSoonLabel', () => {
  it('no warning with more than 48 hours left (a fresh 7-day invite)', () => {
    expect(expiringSoonLabel(inHours(7 * 24), now)).toBeNull();
    expect(expiringSoonLabel(inHours(48.5), now)).toBeNull();
  });

  it('48 down to 24 hours left: "Expires in 2 days"', () => {
    expect(expiringSoonLabel(inHours(48), now)).toBe('Expires in 2 days');
    expect(expiringSoonLabel(inHours(24), now)).toBe('Expires in 2 days');
  });

  it('under 24 hours left: "Expires in under a day"', () => {
    expect(expiringSoonLabel(inHours(23.9), now)).toBe('Expires in under a day');
    expect(expiringSoonLabel(inHours(0.1), now)).toBe('Expires in under a day');
  });

  it('already past, or no date: no warning', () => {
    expect(expiringSoonLabel(inHours(0), now)).toBeNull();
    expect(expiringSoonLabel(inHours(-5), now)).toBeNull();
    expect(expiringSoonLabel(null, now)).toBeNull();
  });
});
