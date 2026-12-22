/**
 * @fileoverview The app's toast messages. Import `toast` from here, never
 * straight from 'sonner' (a test checks): this is where error messages get
 * their behaviour (Ed 2026-12-22).
 *
 * - Error messages stay until the person closes them (X), so they can't be
 *   missed, and have a **Copy** button that copies a report to paste to us:
 *   the message, the error code (src/lib/errorCodes.ts), the technical
 *   detail, the page, the time and the app version.
 * - Every other toast works exactly like sonner's (the 10-second time and
 *   the non-overlapping list are set on the Toaster in components/ui/sonner).
 *
 * @example
 * toast.error('Failed to save email. Please try again.', {
 *   errorCode: 'INV-01',
 *   detail: updateError.message,
 * });
 */

import { toast as sonnerToast, type ExternalToast } from 'sonner';
import type { ErrorCode } from './errorCodes';

/** Extra options an error message can take. */
export interface ErrorToastOptions extends ExternalToast {
  /** Where it came from; shown to the person and in the copied report. */
  errorCode?: ErrorCode;
  /** The technical reason (error.message), only in the copied report. */
  detail?: unknown;
}

/** Turn whatever was caught into readable text. */
function detailText(detail: unknown): string {
  if (detail === undefined || detail === null || detail === '') return '';
  if (detail instanceof Error) return detail.message;
  if (typeof detail === 'string') return detail;
  try {
    return JSON.stringify(detail);
  } catch {
    return String(detail);
  }
}

/**
 * The text the Copy button copies.
 *
 * @returns e.g. "Rack'em Leagues error INV-01\nMessage: ...\nDetail: ...\nPage: ...\nTime: ...\nVersion: ..."
 */
export function buildErrorReport(message: string, errorCode?: ErrorCode, detail?: unknown, now = new Date()): string {
  const lines = [
    `Rack'em Leagues error ${errorCode ?? '(no code)'}`,
    `Message: ${message}`,
  ];
  const d = detailText(detail);
  if (d) lines.push(`Detail: ${d}`);
  lines.push(`Page: ${window.location.pathname}${window.location.search}`);
  lines.push(`Time: ${now.toISOString()}`);
  lines.push(`Version: ${__APP_VERSION__}`);
  return lines.join('\n');
}

/** An error message: stays until closed, shows the code, has Copy. */
function errorToast(message: string, options: ErrorToastOptions = {}) {
  const { errorCode, detail, ...rest } = options;
  return sonnerToast.error(message, {
    description: errorCode ? `Error ${errorCode}` : undefined,
    duration: Infinity,
    closeButton: true,
    action: {
      label: 'Copy',
      onClick: (event) => {
        // Keep the message open after copying (sonner closes it otherwise).
        event.preventDefault();
        void navigator.clipboard
          ?.writeText(buildErrorReport(message, errorCode, detail))
          .then(() => sonnerToast.success('Copied. Paste it in a message to us.'))
          .catch(() => sonnerToast('Could not copy. Please take a screenshot instead.'));
      },
    },
    ...rest,
  });
}

/** sonner's toast, with errors that stay, show a code and can be copied. */
export const toast = Object.assign(
  ((...args: Parameters<typeof sonnerToast>) => sonnerToast(...args)) as typeof sonnerToast,
  sonnerToast,
  { error: errorToast },
);
