/**
 * @fileoverview A form field for choosing one player (Ed 2026-12-31): shows
 * who's chosen (or "Search for a player..."); tapping it opens the Player
 * Picker in a window. Manage Players and Add Staff use it with the
 * Player Pool / All players chips.
 */
import { useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import type { PlayerScope } from '@/api/queries/playerSearch';
import type { PartialMember } from '@/types/member';
import { PlayerPickerDialog } from './PlayerPickerDialog';

interface PlayerPickerFieldProps {
  label: string;
  /** Name of the chosen player, or null when nobody is chosen. */
  selectedName: string | null;
  onPick: (player: PartialMember) => void;
  /** Shows an X to clear the choice when given. */
  onClear?: () => void;
  organizationId: string | null;
  scopes?: PlayerScope[];
  excludeIds?: string[];
  /** The window's title and line under it. */
  title: string;
  description: string;
}

/** The chosen player, tap to choose. */
export function PlayerPickerField({
  label, selectedName, onPick, onClear, organizationId, scopes, excludeIds, title, description,
}: PlayerPickerFieldProps) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex gap-2">
        <Button variant="outline" loadingText="none" className="flex-1 justify-start font-normal"
          aria-label={selectedName ? `${label}: ${selectedName}. Change` : label} onClick={() => setOpen(true)}>
          {selectedName ?? <span className="text-muted-foreground">Search for a player...</span>}
        </Button>
        {selectedName && onClear && (
          <Button variant="ghost" size="icon" loadingText="none" aria-label="Clear" onClick={onClear}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>
      <PlayerPickerDialog open={open} onOpenChange={setOpen} title={title} description={description}
        organizationId={organizationId} onPick={onPick} scopes={scopes} excludeIds={excludeIds} />
    </div>
  );
}
