/**
 * @fileoverview One player in the Player Picker's results: name, player
 * number, and a Placeholder badge when they have no account. Tap to pick.
 */
import { Button } from '@/components/ui/button';
import { PlaceholderBadge } from '@/components/PlaceholderBadge';
import { getPlayerDisplayNumber, isPlaceholderMember, type PartialMember } from '@/types/member';

interface PlayerResultRowProps {
  player: PartialMember;
  onPick: (player: PartialMember) => void;
}

/** A tappable result row. */
export function PlayerResultRow({ player, onPick }: PlayerResultRowProps) {
  return (
    <Button variant="ghost" loadingText="none" className="w-full justify-start gap-2" onClick={() => onPick(player)}>
      <span>{player.first_name} {player.last_name}</span>
      <span className="text-xs text-muted-foreground">{getPlayerDisplayNumber(player)}</span>
      {isPlaceholderMember(player) && <PlaceholderBadge size="sm" />}
    </Button>
  );
}
