/**
 * @fileoverview EMAIL_INVITES_ENABLED: on in staging only (off in production and
 * local dev) unless VITE_EMAIL_INVITES forces it (gated until Ed tests real delivery).
 */

import { describe, it, expect, vi, afterEach } from 'vitest';

async function flagWith(isStaging: boolean, forced?: string) {
  vi.resetModules();
  vi.doMock('./environment', () => ({ isStaging }));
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
