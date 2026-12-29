/**
 * @fileoverview Player codes (Ed 2026-12-29): a player's QR code stands for
 * that player, and its PURPOSE says what it's good for and how long it lasts
 * (supabase/migrations/20261229194634). Today: `add_to_team`, which lives only
 * while it's on the player's screen.
 *
 * The scanner reads codes with readCode (src/components/scan); these calls
 * open, close and look up a code.
 */
import { supabase } from '@/supabaseClient';
import type { PartialMember } from '@/types/member';

/** What a player code is good for. */
export type PlayerCodePurpose = 'add_to_team';

/** The link a player's code holds (a phone camera opens a short note). */
export function playerCodeLink(origin: string, code: string): string {
  return `${origin}/player-code/${code}`;
}

/** Open (or renew) my code for a purpose. @returns the code */
export async function openMyPlayerCode(purpose: PlayerCodePurpose = 'add_to_team'): Promise<string> {
  const { data, error } = await supabase.rpc('open_my_player_code', { p_purpose: purpose });
  if (error) throw error;
  return data;
}

/** Close my code for a purpose (hide, or leave the page). */
export async function closeMyPlayerCode(purpose: PlayerCodePurpose = 'add_to_team'): Promise<void> {
  const { error } = await supabase.rpc('close_my_player_code', { p_purpose: purpose });
  if (error) throw error;
}

/**
 * Who a scanned code stands for, if it's open and made for this purpose.
 * @returns the player, or null when the code is closed, expired or for
 *   something else
 */
export async function resolvePlayerCode(
  code: string, purpose: PlayerCodePurpose = 'add_to_team',
): Promise<PartialMember | null> {
  const { data, error } = await supabase.rpc('resolve_player_code', { p_code: code, p_purpose: purpose });
  if (error) throw error;
  const result = data as { ok: boolean; member?: PartialMember } | null;
  return result?.ok && result.member ? result.member : null;
}
