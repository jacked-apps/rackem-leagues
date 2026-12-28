/**
 * @fileoverview The captain's Team QR code button (Ed 2026-12-28): it's called
 * the team's QR code, opens with the code first, and says that scanning it
 * asks to join this team and the captain approves.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InviteMyTeamButton } from './InviteMyTeamButton';

vi.mock('@/api/hooks/useTeamJoinDistribution', () => ({
  useTeamJoinToken: () => ({ data: 'tok123' }),
  useRotateTeamJoinToken: () => ({ mutate: vi.fn(), isPending: false }),
}));
vi.mock('@/api/hooks/useCurrentMember', () => ({ useMemberFirstName: () => 'Ed' }));

describe('InviteMyTeamButton', () => {
  it("is the Team QR code: the team's code first, saying what scanning does", async () => {
    render(<InviteMyTeamButton teamId="t1" teamName="Eight Ballers" />);
    await userEvent.click(screen.getByRole('button', { name: 'Team QR code' }));
    expect(screen.getByRole('heading', { name: 'Team QR code' })).toBeInTheDocument();
    expect(screen.getByText('Eight Ballers')).toBeInTheDocument();
    expect(
      screen.getByText('Players scan this to ask to join Eight Ballers. You approve or decline each request.'),
    ).toBeInTheDocument();
    // The code is open (not folded behind Show QR Code) and points at the team's join link.
    expect(screen.queryByText('Show QR Code')).not.toBeInTheDocument();
    expect(document.body.querySelector('path[shape-rendering="crispEdges"]')).not.toBeNull();
    expect(screen.getByDisplayValue(`${window.location.origin}/join/tok123`)).toBeInTheDocument();
  });
});
