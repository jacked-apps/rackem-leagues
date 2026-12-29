/**
 * @fileoverview An organization's QR code (Ed 2026-12-28): shown first, named
 * for the organization, saying anyone can scan it to join its Player Pool.
 */
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PoolInviteShare } from './PoolInviteShare';

describe('PoolInviteShare', () => {
  it("shows the organization's QR code first, saying what scanning does", () => {
    render(<PoolInviteShare organizationName="Sams Billiards" joinToken="pool9" />);
    expect(screen.getByText('Organization: Sams Billiards')).toBeInTheDocument();
    expect(
      screen.getByText('Anyone can scan this to join the Player Pool for Sams Billiards and say which nights they can play.'),
    ).toBeInTheDocument();
    expect(document.body.querySelector('path[shape-rendering="crispEdges"]')).not.toBeNull();
    expect(screen.getByDisplayValue(`${window.location.origin}/pool/join/pool9`)).toBeInTheDocument();
  });
});
