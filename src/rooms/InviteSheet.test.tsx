/**
 * @fileoverview A Game Room's invite code is labeled with the room (Ed
 * 2026-12-29: every code says what it stands for).
 */
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { InviteSheet } from './InviteSheet';

const seats = { devices: 1, room_max: 4, used: 1, seats: 4, open: 3 };

describe('InviteSheet', () => {
  it('the QR code is titled "Room: <name>"', () => {
    render(<InviteSheet open onOpenChange={() => {}} joinToken="tok" seats={seats} roomName="8-Ball" />);
    expect(screen.getByText('Room: 8-Ball')).toBeTruthy();
  });
});
