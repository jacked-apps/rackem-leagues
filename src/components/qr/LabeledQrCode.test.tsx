/**
 * @fileoverview Every QR code says what it stands for (Ed 2026-12-29):
 * "Kind: Name", an optional caption, then a scan-safe code (black on white).
 */
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { LabeledQrCode } from './LabeledQrCode';
import { codeTitle } from './codeKinds';

describe('LabeledQrCode', () => {
  it('titles the code "Kind: Name", with the caption under it', () => {
    const { container } = render(
      <LabeledQrCode kind="team" name="Sharks" value="https://x.test/join/t" caption="Scan to ask to join." />,
    );
    expect(screen.getByText('Team: Sharks')).toBeTruthy();
    expect(screen.getByText('Scan to ask to join.')).toBeTruthy();
    // Black on white whatever the theme, so a camera can read it.
    expect(container.querySelector('path[fill="#000000"]')).not.toBeNull();
    expect(container.querySelector('path[fill="#ffffff"]')).not.toBeNull();
  });

  it('names every kind', () => {
    expect(['website', 'organization', 'team', 'tournament', 'room', 'player'].map((k) =>
      codeTitle(k as Parameters<typeof codeTitle>[0], 'X'))).toEqual(
      ['Website: X', 'Organization: X', 'Team: X', 'Tournament: X', 'Room: X', 'Player: X']);
  });
});
