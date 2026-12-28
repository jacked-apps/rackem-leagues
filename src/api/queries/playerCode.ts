/**
 * @fileoverview "My player code" (Ed 2026-12-28): the player's QR code a
 * captain or league operator scans in Edit Team to put them on the roster.
 *
 * Database side: supabase/migrations/20261228225146_player_codes.sql. A code
 * lives only while it's on the player's screen (closed when they leave; a
 * 30-minute backstop covers a closed tab).
 *
 * The QR holds a link, `/player-code/<code>`, so a phone camera that reads it
 * opens a page saying what it's for instead of nothing.
 */
import { supabase } from '@/supabaseClient';
import type { PartialMember } from '@/types';

const PATH = '/player-code/';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The link inside a player's QR code. */
export function playerCodeLink(origin: string, code: string): string {
  return `${origin}${PATH}${code}`;
}

/**
 * The code inside a scanned player-code link, or null if the text isn't one.
 * Accepts any site's link (staging and production share the database only
 * within themselves, so a wrong-site code simply won't be found).
 */
export function codeFromScan(text: string): string | null {
  let url: URL;
  try {
    url = new URL(text.trim());
  } catch {
    return null;
  }
  if (!url.pathname.startsWith(PATH)) return null;
  const code = url.pathname.slice(PATH.length).replace(/\/$/, '');
  return UUID.test(code) ? code : null;
}

/** Make a fresh code for me (replaces any old one). */
export async function openMyPlayerCode(): Promise<string> {
  const { data, error } = await supabase.rpc('open_my_player_code');
  if (error) throw error;
  return data as string;
}

/** Erase my code. */
export async function closeMyPlayerCode(): Promise<void> {
  const { error } = await supabase.rpc('close_my_player_code');
  if (error) throw error;
}

/**
 * Who a scanned code belongs to, or null if it's unknown, closed or too old.
 *
 * @throws if the call itself fails (network / database)
 */
export async function resolvePlayerCode(code: string): Promise<PartialMember | null> {
  const { data, error } = await supabase.rpc('resolve_player_code', { p_code: code });
  if (error) throw error;
  const result = data as { ok: boolean; member?: PartialMember } | null;
  return result?.ok && result.member ? result.member : null;
}
