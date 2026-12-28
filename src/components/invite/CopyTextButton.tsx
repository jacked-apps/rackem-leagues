/**
 * @fileoverview A button that copies some text and says "Copied!" for two
 * seconds. Used by the captain's Invite request system (copy the message,
 * copy the link). The check icon AND the word change, so it reads without
 * colour.
 */
import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { copyText } from '@/utils/clipboard';

interface CopyTextButtonProps {
  /** What goes on the clipboard. */
  text: string;
  /** The button's words before copying, e.g. "Copy message". */
  label: string;
  /** Button look; defaults to the main (filled) button. */
  variant?: 'default' | 'outline';
}

/**
 * Copy `text` on tap, then show "Copied!" briefly.
 *
 * @example <CopyTextButton text={joinUrl} label="Copy link" variant="outline" />
 */
export const CopyTextButton: React.FC<CopyTextButtonProps> = ({ text, label, variant = 'default' }) => {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await copyText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Button type="button" variant={variant} loadingText="none" onClick={copy} className="w-full gap-2">
      {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
      {copied ? 'Copied!' : label}
    </Button>
  );
};
