/**
 * @fileoverview A value that only updates once it has stopped changing for a
 * moment. Used so search boxes ask the server once per pause, not per key.
 */
import { useEffect, useState } from 'react';

/**
 * @param value The fast-changing value (e.g. what's typed).
 * @param delayMs How long it must be still before it's passed on.
 * @returns The value as of the last pause.
 */
export function useDebouncedValue<T>(value: T, delayMs = 250): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return settled;
}
