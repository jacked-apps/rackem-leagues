/**
 * @fileoverview Edit Team's "Scan a player's code" button (Ed 2026-12-28):
 * opens the camera (ScanPlayerCodeDialog) and hands back the scanned player.
 * Edit Team decides where they go in the roster (placeScannedPlayer).
 */
import React, { useState } from 'react';
import { QrCode } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { PartialMember } from '@/types';
import { ScanPlayerCodeDialog } from './ScanPlayerCodeDialog';

interface ScanPlayerCodeButtonProps {
  /** The player whose code was scanned. */
  onFound: (member: PartialMember) => void;
}

export const ScanPlayerCodeButton: React.FC<ScanPlayerCodeButtonProps> = ({ onFound }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="outline" loadingText="none" className="gap-2" onClick={() => setOpen(true)}>
        <QrCode className="h-4 w-4" aria-hidden />
        Scan a player's code
      </Button>
      <ScanPlayerCodeDialog open={open} onOpenChange={setOpen} onFound={onFound} />
    </>
  );
};
