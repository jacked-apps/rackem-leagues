/**
 * @fileoverview "Scan a QR code" (Ed 2026-12-27): the general scanner on My
 * Teams. Takes any code a player can act on and opens its page: a team's
 * Ask to join, an organization's pool, a tournament, a room, the app.
 * A player's code is for captains (Edit Team), so it gets told so.
 *
 * Built on the one Scanner (Ed 2026-12-29).
 */
import { useNavigate } from 'react-router-dom';
import type { CodeKind } from '@/components/qr';
import { Scanner } from './Scanner';
import type { ReadCode } from './readCode';

/** Every kind a player can open themselves. */
const OPENS: CodeKind[] = ['team', 'organization', 'tournament', 'room', 'website'];

interface ScanCodeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Scan any of our codes and open its page. */
export function ScanCodeDialog({ open, onOpenChange }: ScanCodeDialogProps) {
  const navigate = useNavigate();
  const openCode = (code: ReadCode) => {
    // Another copy of the site (live vs staging) opens there, not here.
    if (code.otherSiteUrl) window.location.assign(code.otherSiteUrl);
    else navigate(code.path);
  };
  return (
    <Scanner open={open} onOpenChange={onOpenChange} title="Scan a QR code" accept={OPENS} onCode={openCode}
      description="Point your camera at a team's QR code to ask to join the team, or at an organization's QR code to join its Player Pool. Your browser may ask to use the camera first." />
  );
}
