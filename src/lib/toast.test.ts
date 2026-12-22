/**
 * @fileoverview The app's toast wrapper (src/lib/toast.ts), Ed 2026-12-22:
 * error messages stay until closed, show their code, and Copy copies a report
 * we can diagnose from. Other toasts pass straight through.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

const sonnerError = vi.fn();
const sonnerSuccess = vi.fn();
vi.mock('sonner', () => ({
  toast: Object.assign(vi.fn(), { error: (...a: unknown[]) => sonnerError(...a), success: (...a: unknown[]) => sonnerSuccess(...a) }),
}));

import { toast, buildErrorReport } from './toast';

beforeEach(() => vi.clearAllMocks());

describe('toast.error', () => {
  it('stays until closed and shows its code', () => {
    toast.error('Failed to save email. Please try again.', { errorCode: 'INV-01', detail: 'permission denied' });
    const [message, opts] = sonnerError.mock.calls[0];
    expect(message).toBe('Failed to save email. Please try again.');
    expect(opts).toMatchObject({ duration: Infinity, closeButton: true, description: 'Error INV-01' });
    expect(opts.action.label).toBe('Copy');
  });

  it('Copy copies the report and keeps the message open', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    toast.error('Failed to save email. Please try again.', { errorCode: 'INV-01', detail: new Error('permission denied') });
    const event = { preventDefault: vi.fn() };
    sonnerError.mock.calls[0][1].action.onClick(event);
    expect(event.preventDefault).toHaveBeenCalled();
    const copied: string = writeText.mock.calls[0][0];
    expect(copied).toContain('error INV-01');
    expect(copied).toContain('Message: Failed to save email. Please try again.');
    expect(copied).toContain('Detail: permission denied');
    await vi.waitFor(() => expect(sonnerSuccess).toHaveBeenCalled());
  });

  it('an error without a code still stays and can be copied', () => {
    toast.error('Please enter an email address');
    expect(sonnerError.mock.calls[0][1]).toMatchObject({ duration: Infinity, closeButton: true, description: undefined });
  });

  it('other toasts pass through unchanged', () => {
    toast.success('Email saved');
    expect(sonnerSuccess).toHaveBeenCalledWith('Email saved');
  });
});

describe('buildErrorReport', () => {
  it('lists code, message, detail, page, time and version, one per line', () => {
    window.history.pushState({}, '', '/claim-player?token=t1');
    const report = buildErrorReport('Boom', 'INV-03', 'failed', new Date('2026-12-22T19:00:00Z'));
    expect(report.split('\n')).toEqual([
      "Rack'em Leagues error INV-03",
      'Message: Boom',
      'Detail: failed',
      'Page: /claim-player?token=t1',
      'Time: 2026-12-22T19:00:00.000Z',
      `Version: ${__APP_VERSION__}`,
    ]);
  });
});
