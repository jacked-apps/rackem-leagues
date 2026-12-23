/**
 * @fileoverview The success screen's sentence after claiming a placeholder
 * (Ed 2026-12-23). It used to list our bookkeeping ("1 team membership, 1
 * lineup assignment"); now it says what that means for the player.
 */
import type { MergeStats } from './claimPlayerTypes';

/**
 * "Your 23 games and stats and your lineup spots are yours now." Only what
 * actually moved is named; with nothing to move it's about their roster spot.
 *
 * @param stats - What the merge moved, or null
 */
export function claimSuccessSentence(stats: MergeStats | null): string {
  const parts: string[] = [];
  if (stats && stats.gamesTransferred > 0) {
    parts.push(`your ${stats.gamesTransferred} ${stats.gamesTransferred === 1 ? 'game' : 'games'} and stats`);
  }
  if (stats && stats.lineupsTransferred > 0) parts.push('your lineup spots');
  if (parts.length === 0) return 'Your spot on the team is yours now.';
  const joined = parts.join(' and ');
  return `${joined.charAt(0).toUpperCase()}${joined.slice(1)} are yours now.`;
}
