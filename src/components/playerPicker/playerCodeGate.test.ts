/**
 * @fileoverview Player codes are staging-only until Ed tests them on a real
 * phone (docs/list/2026-12-29-gated-player-codes.md).
 */
import { describe, it, expect } from 'vitest';
import { showPlayerCodes } from './playerCodeGate';

describe('showPlayerCodes', () => {
  it('off in production, on everywhere else', () => {
    expect(showPlayerCodes(true)).toBe(false);
    expect(showPlayerCodes(false)).toBe(true);
  });
});
