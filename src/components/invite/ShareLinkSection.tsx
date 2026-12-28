/**
 * @fileoverview ShareLinkSection Component
 *
 * Section for sharing registration links via copy or QR code.
 * Used in InvitePlayerModal to provide alternative invite methods.
 *
 * Features:
 * - Copy link to clipboard
 * - Expandable QR code display
 * - Staging environment warning
 *
 * @example
 * <ShareLinkSection
 *   registrationLink={registrationLink}
 *   isStaging={isStaging}
 * />
 */

import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Copy, Check, QrCode, ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react';
import { copyText } from '@/utils/clipboard';

interface ShareLinkSectionProps {
  /** The registration link to share */
  registrationLink: string;
  /** Whether this is a staging environment */
  isStaging?: boolean;
  /**
   * Optional ready-to-send invite message (already including the link). When
   * provided, a primary "Copy invite message" button is shown so the sharer can
   * paste a friendly, self-explanatory text — not a naked URL — straight into a
   * text/email. The bare-link copy + QR (which key on `registrationLink`) stay
   * as a secondary "just the link" affordance. When omitted, this component
   * behaves exactly as before (link-only).
   */
  shareMessage?: string;
  /**
   * QR-first mode (Ed 2026-12-28: scanning is the fastest way in). When set, the
   * QR code is shown open at the TOP under this title (e.g. "Eight Ballers' QR
   * code"), with `qrCaption` saying what scanning it does. The message and
   * link follow as "or send it" options. Omit for the old link-first layout.
   */
  qrTitle?: string;
  /** One plain sentence under the QR: what happens when someone scans it. */
  qrCaption?: string;
}


/**
 * ShareLinkSection Component
 *
 * Provides copy link and QR code functionality for sharing invite links.
 */
export const ShareLinkSection: React.FC<ShareLinkSectionProps> = ({
  registrationLink,
  isStaging = false,
  shareMessage,
  qrTitle,
  qrCaption,
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [showQrCode, setShowQrCode] = useState(false);

  /**
   * Copy the bare registration link to clipboard.
   */
  const handleCopyLink = async () => {
    await copyText(registrationLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  /**
   * Copy the full ready-to-send invite message (blurb + link) to clipboard.
   */
  const handleCopyMessage = async () => {
    if (!shareMessage) return;
    await copyText(shareMessage);
    setCopiedMessage(true);
    setTimeout(() => setCopiedMessage(false), 2000);
  };

  return (
    <div className="space-y-4">
      {/* QR-first: the code, big and open, with what scanning it does. */}
      {qrTitle && (
        <div className="space-y-2 text-center">
          <p className="text-base font-semibold">{qrTitle}</p>
          {qrCaption && <p className="text-sm text-muted-foreground">{qrCaption}</p>}
          <div className="flex justify-center p-2 bg-card rounded-lg border">
            <QRCodeSVG value={registrationLink} size={220} level="M" includeMargin={true} />
          </div>
          <p className="pt-2 text-xs text-muted-foreground">Not together? Send it instead:</p>
        </div>
      )}

      {/* Ready-to-send invite message — only when a shareMessage is supplied.
          This is the primary action for the captain flow: one tap copies a
          friendly, self-explanatory text the player can act on. */}
      {shareMessage && (
        <div className="space-y-2">
          <Label className="text-sm font-medium">Invite message</Label>
          <p className="text-xs text-muted-foreground">
            Copy a ready-to-send message (with the link) and paste it into a text
            or email to your players.
          </p>
          <div className="rounded-md border bg-muted p-3 text-xs whitespace-pre-wrap text-muted-foreground">
            {shareMessage}
          </div>
          <Button
            type="button"
            variant="default"
            loadingText="none"
            onClick={handleCopyMessage}
            className="w-full gap-2"
          >
            {copiedMessage ? (
              <>
                <Check className="h-4 w-4" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy invite message
              </>
            )}
          </Button>
        </div>
      )}

      {/* Share Link */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">
          {shareMessage ? 'Or just the link' : 'Share link'}
        </Label>
        <p className="text-xs text-muted-foreground">
          Copy the link to share via text, social media, or other messaging apps.
        </p>

        {/* Environment Warning - staging only */}
        {isStaging && (
          <div className="flex items-start gap-2 p-3 bg-info/10 border border-info/40 rounded-lg">
            <AlertTriangle className="h-4 w-4 text-info mt-0.5 shrink-0" />
            <div className="text-xs text-info">
              <p className="font-medium">Staging Environment</p>
              <p>This link points to the staging site, not production.</p>
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <Input
            readOnly
            value={registrationLink}
            className="flex-1 text-sm bg-muted"
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={handleCopyLink}
            className="shrink-0"
            title="Copy link"
          >
            {copied ? (
              <Check className="h-4 w-4 text-success" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </Button>
        </div>
        {copied && (
          <p className="text-xs text-success">Link copied to clipboard!</p>
        )}
      </div>

      {/* QR Code (collapsed; QR-first mode already shows it at the top) */}
      {!qrTitle && (
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setShowQrCode(!showQrCode)}
          className="flex items-center justify-between w-full text-left"
        >
          <div className="flex items-center gap-2">
            <QrCode className="h-4 w-4 text-muted-foreground" />
            <Label className="text-sm font-medium cursor-pointer">Show QR Code</Label>
          </div>
          {showQrCode ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </button>

        {showQrCode && (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Have them scan this code with their phone to open the link.
            </p>
            <div className="flex justify-center p-4 bg-card rounded-lg border">
              <QRCodeSVG
                value={registrationLink}
                size={180}
                level="M"
                includeMargin={true}
              />
            </div>
          </div>
        )}
      </div>
      )}
    </div>
  );
};
