/**
 * @fileoverview The invite text names the join page's real button.
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { ASK_TO_JOIN_LABEL, buildJoinShareMessage } from './joinWording';

describe('team invite wording', () => {
  it('tells the player to tap the button the join page actually shows', () => {
    const msg = buildJoinShareMessage('Diego', 'Pocket Pounderz', 'https://x/join/abc');
    expect(msg).toContain('tap "Ask to join this team."');
    expect(msg).not.toContain('Add me');
    expect(msg).toContain('Diego has invited you to join Pocket Pounderz!');
    expect(msg).toContain('https://x/join/abc');
  });

  it('falls back to "Your captain" when the name is blank', () => {
    expect(buildJoinShareMessage('  ', 'T', 'u')).toMatch(/^Your captain has invited you/);
  });

  it('the label renders as a button name', () => {
    render(createElement('button', null, ASK_TO_JOIN_LABEL));
    expect(screen.getByRole('button', { name: 'Ask to join this team' })).toBeTruthy();
  });
});
