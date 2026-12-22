/**
 * @fileoverview The invite function must allow every header supabase-js sends,
 * or the browser blocks the Email button's call (staging, 2026-12-22:
 * "Request header field x-client-info is not allowed").
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { corsHeaders } from '../../../supabase/functions/_shared/cors';

const allowed = corsHeaders['Access-Control-Allow-Headers'].toLowerCase().split(/\s*,\s*/);

describe('edge function CORS', () => {
  it.each(['authorization', 'x-client-info', 'apikey', 'content-type'])(
    'allows the %s header that supabase-js sends',
    (header) => {
      expect(allowed).toContain(header);
    },
  );

  it('send-invite uses the shared headers, not its own list', () => {
    const src = readFileSync('supabase/functions/send-invite/index.ts', 'utf8');
    expect(src).toMatch(/import \{ corsHeaders \} from "\.\.\/_shared\/cors\.ts"/);
    expect(src).not.toMatch(/Access-Control-Allow-Headers/);
  });
});
