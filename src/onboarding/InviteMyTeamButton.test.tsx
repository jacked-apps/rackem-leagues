/**
 * @fileoverview The captain's Invite request system (Ed 2026-12-28): the
 * button and dialog are named for the system, the options are numbered and
 * fold (only the QR code open at first), each option hands out the team's one
 * join link, and help explains how to build the team.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InviteMyTeamButton } from './InviteMyTeamButton';

vi.mock('@/api/hooks/useTeamJoinDistribution', () => ({
  useTeamJoinToken: () => ({ data: 'tok123' }),
  useRotateTeamJoinToken: () => ({ mutate: vi.fn(), isPending: false }),
}));
vi.mock('@/api/hooks/useCurrentMember', () => ({ useMemberFirstName: () => 'Ed' }));

const link = `${window.location.origin}/join/tok123`;

async function open() {
  render(<InviteMyTeamButton teamId="t1" teamName="Eight Ballers" />);
  await userEvent.click(screen.getByRole('button', { name: 'Invite request system' }));
}

describe('InviteMyTeamButton (Invite request system)', () => {
  it('is named for the system and opens on Option 1, the QR code', async () => {
    await open();
    expect(screen.getByRole('heading', { name: 'Invite request system' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Option 1: Scan the QR code' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Players scan this to ask to join Eight Ballers. You add or decline each request.')).toBeInTheDocument();
    expect(document.body.querySelector('path[shape-rendering="crispEdges"]')).not.toBeNull();
    // The other options start folded.
    expect(screen.getByRole('button', { name: 'Option 2: Ready-to-send message' })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByRole('button', { name: 'Option 3: Just the link' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('Option 2 is the ready-to-send message with the team link, for group texts and email', async () => {
    await open();
    await userEvent.click(screen.getByRole('button', { name: 'Option 2: Ready-to-send message' }));
    expect(screen.getByText('Best for a group text or email. Copy it, paste it, send it.')).toBeInTheDocument();
    expect(screen.getByText(/Ed has invited you to join Eight Ballers!/)).toHaveTextContent(link);
    expect(screen.getByRole('button', { name: 'Copy message' })).toBeInTheDocument();
    // One open at a time: the QR folded shut.
    expect(screen.getByRole('button', { name: 'Option 1: Scan the QR code' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('Option 3 is just the team link, to send any way', async () => {
    await open();
    await userEvent.click(screen.getByRole('button', { name: 'Option 3: Just the link' }));
    expect(screen.getByText('Copy this link and get it to the player your favorite way: text, email, DM.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Team join link' })).toHaveValue(link);
    expect(screen.getByRole('button', { name: 'Copy link' })).toBeInTheDocument();
  });

  it('has help on how to build the team, on the button and in the dialog', async () => {
    render(<InviteMyTeamButton teamId="t1" teamName="Eight Ballers" />);
    expect(screen.getByRole('button', { name: 'More information: How to build your team' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Invite request system' }));
    expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'More information: How to build your team' })).toBeInTheDocument();
  });
});
