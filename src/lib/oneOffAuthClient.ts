/**
 * @fileoverview A Supabase client that never stores or refreshes a session.
 *
 * Signing in or up with the app's own client replaces whoever is signed in on
 * this device. Two flows must not do that:
 *  - Device Handoff: a player makes their account on the captain's phone; the
 *    captain must stay signed in (src/api/mutations/deviceHandoff.ts).
 *  - "This isn't me" on the invite landing page: the person proves they own
 *    the invited email with the email's one-time key, declines, and is never
 *    signed in on their device (src/api/mutations/declineInviteFromEmail.ts).
 *
 * Each call makes a fresh client; nothing it signs into outlives the call.
 */
import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database.types';

/** A fresh client whose sessions live only in memory, for one task. */
export function oneOffAuthClient() {
  return createClient<Database>(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'rackem-one-off' },
  });
}
