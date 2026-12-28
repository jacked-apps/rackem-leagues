/**
 * @fileoverview isSimilarName: which placeholders get the "similar name" hint
 * when someone asks to join (Ed 2026-12-28: "especially if it matches the name
 * of one or is close").
 */
import { describe, it, expect } from 'vitest';
import { isSimilarName } from './placeholderMatch';

describe('isSimilarName', () => {
  it('same first name, short last name', () => {
    expect(isSimilarName('Jordan Quick', 'Jordan Q.')).toBe(true);
  });
  it('same last name, initial first name', () => {
    expect(isSimilarName('Jordan Quick', 'J Quick')).toBe(true);
  });
  it('just a first name', () => {
    expect(isSimilarName('Jordan Quick', 'jordan')).toBe(true);
  });
  it('both initials fit', () => {
    expect(isSimilarName('Jordan Quick', 'J. Q.')).toBe(true);
  });
  it('a different person', () => {
    expect(isSimilarName('Jordan Quick', 'Pat Other')).toBe(false);
  });
  it('only one initial fits is not enough', () => {
    expect(isSimilarName('Jordan Quick', 'J. Smith')).toBe(false);
  });
  it('a one-letter word never counts as a shared name', () => {
    expect(isSimilarName('Jordan Q', 'Pat Q')).toBe(false);
  });
  it('blank names never match', () => {
    expect(isSimilarName('', 'Jordan')).toBe(false);
  });
});
