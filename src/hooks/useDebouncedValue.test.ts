/**
 * @fileoverview useDebouncedValue passes a value on only after it has been
 * still for the delay (so a search box asks once per pause, not per key).
 */
import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useDebouncedValue } from './useDebouncedValue';

describe('useDebouncedValue', () => {
  it('holds the old value while typing, then passes on the last one', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ v }) => useDebouncedValue(v, 250), { initialProps: { v: '' } });
    rerender({ v: 's' });
    act(() => { vi.advanceTimersByTime(200); });
    rerender({ v: 'sa' });
    act(() => { vi.advanceTimersByTime(200); });
    expect(result.current).toBe('');
    act(() => { vi.advanceTimersByTime(50); });
    expect(result.current).toBe('sa');
    vi.useRealTimers();
  });
});
