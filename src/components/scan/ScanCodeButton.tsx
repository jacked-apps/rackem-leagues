/**
 * @fileoverview "Scan a QR code" button that opens the in-app QR scanner
 * (Ed 2026-12-27). Big on the "no teams yet" screen, small on My Teams.
 */
import { useState } from 'react';
import { ScanLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScanCodeDialog } from './ScanCodeDialog';

interface ScanCodeButtonProps {
  /** Button look; defaults to the main (filled) style. */
  variant?: 'default' | 'outline';
  size?: 'default' | 'sm' | 'lg';
  className?: string;
}

/** Opens the camera to scan a team's (or any Rack'em) QR code. */
export function ScanCodeButton({ variant = 'default', size = 'default', className }: ScanCodeButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} size={size} className={className} loadingText="none" onClick={() => setOpen(true)}>
        <ScanLine className="h-4 w-4" />
        Scan a QR code
      </Button>
      <ScanCodeDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
