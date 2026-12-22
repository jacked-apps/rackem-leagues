/**
 * @fileoverview Toaster settings (Ed 2026-12-22): normal messages stay 10
 * seconds, and several show as a full list instead of stacked on top of
 * each other.
 */

import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';

const sonnerProps = vi.fn();
vi.mock('sonner', () => ({ Toaster: (p: Record<string, unknown>) => { sonnerProps(p); return null; } }));

import { Toaster } from './sonner';

describe('Toaster', () => {
  it('keeps messages 10 seconds and lists them without overlapping', () => {
    render(<Toaster position="top-right" />);
    expect(sonnerProps.mock.calls[0][0]).toMatchObject({ duration: 10000, expand: true, visibleToasts: 6, position: 'top-right' });
  });
});
