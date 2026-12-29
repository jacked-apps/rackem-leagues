/**
 * @fileoverview Chip labels for the Player Picker's scopes. Kept out of the
 * component file so it only exports components (react-refresh).
 */
import type { PlayerScope } from '@/api/queries/playerSearch';

/** What each scope chip says. */
export const SCOPE_LABELS: Record<PlayerScope, string> = {
  pool: 'Player Pool',
  all: 'All players',
};
