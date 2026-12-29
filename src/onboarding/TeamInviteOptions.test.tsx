/**
 * @fileoverview The captain's team code names its team (Ed 2026-12-29: it
 * used to say only "Option 1: Scan the QR code").
 */
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TeamInviteOptions } from './TeamInviteOptions';

describe('TeamInviteOptions', () => {
  it('the QR code is titled with the team', () => {
    render(<TeamInviteOptions teamName="Sharks" joinUrl="https://x.test/join/t" shareMessage="Join us" />);
    expect(screen.getByText('Team: Sharks')).toBeTruthy();
  });
});
