/**
 * @fileoverview The ways a captain can invite players, inside the Invite
 * request system (Ed 2026-12-28). Every option hands out the SAME team link
 * (/join/:token); a player who opens it asks to join, and the captain adds or
 * declines. The full list, and why, is in docs/guides/invite-request-system.md.
 *
 *   Option 1: Scan the QR code       (open by default: fastest in person)
 *   Option 2: Ready-to-send message  (best for a group text or email)
 *   Option 3: Just the link          (send it any way you like)
 *
 * Each option folds open and shut; only one is open at a time.
 */
import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Input } from '@/components/ui/input';
import { CopyTextButton } from '@/components/invite/CopyTextButton';

interface TeamInviteOptionsProps {
  teamName: string;
  /** The team's join link. */
  joinUrl: string;
  /** The ready-to-send message (already includes the link). */
  shareMessage: string;
}

/** One option's folding row. */
const Option: React.FC<{ value: string; title: string; children: React.ReactNode }> = ({ value, title, children }) => (
  <AccordionItem value={value}>
    <AccordionTrigger className="text-sm font-semibold">{title}</AccordionTrigger>
    <AccordionContent className="space-y-3">{children}</AccordionContent>
  </AccordionItem>
);

export const TeamInviteOptions: React.FC<TeamInviteOptionsProps> = ({ teamName, joinUrl, shareMessage }) => (
  <Accordion type="single" collapsible defaultValue="qr">
    <Option value="qr" title="Option 1: Scan the QR code">
      <p className="text-sm text-muted-foreground">
        Players scan this to ask to join {teamName}. You add or decline each request.
      </p>
      <div className="flex justify-center p-2 bg-card rounded-lg border">
        <QRCodeSVG value={joinUrl} size={220} level="M" includeMargin={true} />
      </div>
    </Option>

    <Option value="message" title="Option 2: Ready-to-send message">
      <p className="text-sm text-muted-foreground">
        Best for a group text or email. Copy it, paste it, send it.
      </p>
      <div className="rounded-md border bg-muted p-3 text-xs whitespace-pre-wrap text-muted-foreground">
        {shareMessage}
      </div>
      <CopyTextButton text={shareMessage} label="Copy message" />
    </Option>

    <Option value="link" title="Option 3: Just the link">
      <p className="text-sm text-muted-foreground">
        Copy this link and get it to the player your favorite way: text, email, DM.
      </p>
      <Input readOnly value={joinUrl} aria-label="Team join link" className="text-sm bg-muted" />
      <CopyTextButton text={joinUrl} label="Copy link" variant="outline" />
    </Option>
  </Accordion>
);
