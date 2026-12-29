/**
 * @fileoverview A QR code with its title (Ed 2026-12-29): every code says what
 * it stands for, e.g. "Team: Sharks". A code can't be shown without a kind and
 * a name, so none can appear unlabeled.
 */
import { QrImage } from './QrImage';
import { codeTitle, type CodeKind } from './codeKinds';

interface LabeledQrCodeProps {
  kind: CodeKind;
  /** Which one, e.g. the team's name. */
  name: string;
  /** The link the code holds. */
  value: string;
  /** One line saying what scanning it does. */
  caption?: string;
  size?: number;
}

/** "Kind: Name", an optional caption, and the code. */
export function LabeledQrCode({ kind, name, value, caption, size }: LabeledQrCodeProps) {
  return (
    <figure className="space-y-2 text-center">
      <figcaption className="space-y-1">
        <p className="text-base font-semibold">{codeTitle(kind, name)}</p>
        {caption && <p className="text-sm text-muted-foreground">{caption}</p>}
      </figcaption>
      <div className="flex justify-center rounded-lg border bg-white p-2">
        <QrImage value={value} size={size} />
      </div>
    </figure>
  );
}
