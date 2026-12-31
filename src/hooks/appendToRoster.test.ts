/**
 * @fileoverview A newly added player goes to the bottom of the roster list
 * (Ed 2026-12-31: mid-list adds got missed).
 */
import { describe, it, expect } from 'vitest';
import { appendToRoster } from './appendToRoster';

describe('appendToRoster', () => {
  it('goes after everyone already there, even with a gap left by a removal', () => {
    expect(appendToRoster(['a', '', 'b', ''], 'c')).toEqual(['a', 'b', 'c', '']);
  });
  it('keeps the number of spots', () => {
    expect(appendToRoster(['', '', ''], 'c')).toEqual(['c', '', '']);
  });
});
