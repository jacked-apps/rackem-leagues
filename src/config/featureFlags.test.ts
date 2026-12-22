/**
 * @fileoverview EMAIL_INVITES_ENABLED: on in staging and production, off in
 * local dev (no mailbox there) unless VITE_EMAIL_INVITES forces it.
 */

import { describe, it, expect, vi, afterEach } from 'vitest';

async function flagWith(isDevelopment: boolean, forced?: string) {
  vi.resetModules();
  vi.doMock('./environment', () => ({ isDevelopment }));
  if (forced !== undefined) vi.stubEnv('VITE_EMAIL_INVITES', forced);
  return (await import('./featureFlags')).EMAIL_INVITES_ENABLED;
}

describe('EMAIL_INVITES_ENABLED', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.doUnmock('./environment'); });

  it('is on in staging and production', async () => {
    expect(await flagWith(false, '')).toBe(true);
  });

  it('is off in local dev', async () => {
    expect(await flagWith(true, '')).toBe(false);
  });

  it('can be forced on in local dev', async () => {
    expect(await flagWith(true, 'true')).toBe(true);
  });
});
