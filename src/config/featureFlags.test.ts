/**
 * @fileoverview EMAIL_INVITES_ENABLED: on in staging only (off in production and
 * local dev) unless VITE_EMAIL_INVITES forces it (gated until Ed tests real delivery).
 * ONE_TAP_INVITES_ENABLED: on everywhere but production (gated, onboarding 2.1).
 */

import { describe, it, expect, vi, afterEach } from 'vitest';

async function flagWith(isStaging: boolean, forced?: string) {
  vi.resetModules();
  vi.doMock('./environment', () => ({ isStaging, isProduction: false }));
  if (forced !== undefined) vi.stubEnv('VITE_EMAIL_INVITES', forced);
  return (await import('./featureFlags')).EMAIL_INVITES_ENABLED;
}

describe('EMAIL_INVITES_ENABLED', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.doUnmock('./environment'); });

  it('is on in staging', async () => {
    expect(await flagWith(true, '')).toBe(true);
  });

  it('is off everywhere else (production, local dev)', async () => {
    expect(await flagWith(false, '')).toBe(false);
  });

  it('can still be forced on', async () => {
    expect(await flagWith(false, 'true')).toBe(true);
  });
});

async function oneTapWith(isProduction: boolean, forced?: string) {
  vi.resetModules();
  vi.doMock('./environment', () => ({ isStaging: false, isProduction }));
  if (forced !== undefined) vi.stubEnv('VITE_ONE_TAP_INVITES', forced);
  return (await import('./featureFlags')).ONE_TAP_INVITES_ENABLED;
}

describe('ONE_TAP_INVITES_ENABLED', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.doUnmock('./environment'); });

  it('is off in production (gated until checked on staging)', async () => {
    expect(await oneTapWith(true, '')).toBe(false);
  });

  it('is on in staging and local dev', async () => {
    expect(await oneTapWith(false, '')).toBe(true);
  });

  it('can be forced on in production', async () => {
    expect(await oneTapWith(true, 'true')).toBe(true);
  });
});
