/**
 * @fileoverview The QR image itself, always black on white so a camera can
 * read it in any theme (dark mode would otherwise invert it). Every code in
 * the app draws through this, usually via LabeledQrCode.
 */
import { forwardRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';

interface QrImageProps {
  /** The link the code holds. */
  value: string;
  /** Pixel size of the drawing (CSS can scale it). */
  size?: number;
  className?: string;
}

/** A scan-safe QR image. The ref is the <svg> (e.g. to download it). */
export const QrImage = forwardRef<SVGSVGElement, QrImageProps>(function QrImage(
  { value, size = 220, className }, ref,
) {
  return (
    <QRCodeSVG ref={ref} value={value} size={size} level="M" includeMargin
      fgColor="#000000" bgColor="#ffffff" className={className} />
  );
});
