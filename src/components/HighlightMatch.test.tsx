/**
 * @fileoverview HighlightMatch marks where a search matched: every place,
 * ignoring case, with typed special characters treated as plain text, and
 * nothing marked for a blank search or no exact match.
 */

import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { HighlightMatch } from './HighlightMatch';

/** The marked pieces, in order. */
function marks(text: string, query: string): string[] {
  const { container } = render(<HighlightMatch text={text} query={query} />);
  return [...container.querySelectorAll('mark')].map((m) => m.textContent ?? '');
}

describe('HighlightMatch', () => {
  it('marks the "91" inside a zip, and keeps the whole text', () => {
    const { container } = render(<HighlightMatch text="Zip: 89101" query="91" />);
    expect(container.textContent).toBe('Zip: 89101');
    expect(container.querySelector('mark')?.textContent).toBe('91');
  });

  it('ignores case but shows the text as written, and marks every place it appears', () => {
    expect(marks('Pool Pal Pool', 'POOL')).toEqual(['Pool', 'Pool']);
  });

  it('ignores spaces around the search', () => {
    expect(marks('Sam\'s Tavern', ' tav ')).toEqual(['Tav']);
  });

  it('treats typed symbols as plain characters', () => {
    expect(marks('8-Ball (Mesa)', '(m')).toEqual(['(M']);
  });

  it('marks nothing for a blank search or a spelling-only match', () => {
    expect(marks('Billiards', '')).toEqual([]);
    expect(marks('Billiards', 'biliards')).toEqual([]);
  });
});
