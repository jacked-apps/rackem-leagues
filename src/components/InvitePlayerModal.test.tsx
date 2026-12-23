/**
 * @fileoverview The invite dialog's Email button (Ed 2026-12-22): it reads
 * "Save & Email" while the typed address isn't saved (it saves it too), and
 * if that save fails it stops: no email goes out for an address that isn't
 * on the player.
 *
 * Its Share link / QR is the player's personal invite link, and only once
 * there is a live invite (2026-12-22): the old /register?claim= link let
 * anyone with it take over the placeholder.
 *
 * Onboarding 2.5: from outside a team the Email button still works. It
 * invites the player to the organization (Player Pool), sent by me.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const mockEq = vi.fn();
const mockSend = vi.fn();
let mockInvite: unknown = null;
vi.mock('@/supabaseClient', () => ({
  supabase: { from: () => ({ update: () => ({ eq: (...a: unknown[]) => mockEq(...a) }) }) },
}));
vi.mock('@/api/mutations/sendInvite', () => ({ sendInviteEmail: (p: unknown) => mockSend(p) }));
vi.mock('@/config/featureFlags', () => ({ EMAIL_INVITES_ENABLED: true }));
vi.mock('@/api/hooks', () => ({
  useInviteStatuses: () => ({ getInviteStatus: () => mockInvite, refetch: vi.fn() }),
  usePlayerTeamCount: () => ({ teamCount: 1 }),
  useMemberId: () => 'me',
}));
vi.mock('@/api/hooks/useUserProfile', () => ({
  useUserProfile: () => ({ member: { id: 'me', first_name: 'Lee', last_name: 'Operator' } }),
}));
vi.mock('@/lib/toast', () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

import { InvitePlayerModal } from './InvitePlayerModal';

function renderDialog() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <InvitePlayerModal
        open
        onOpenChange={() => {}}
        playerId="p1"
        playerName="Test Newguy"
        teamId="t1"
        teamName="Pocket Pounderz"
        captainName="Diego Velasquez"
        captainMemberId="c1"
      />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockInvite = null;
});

describe('InvitePlayerModal Email button', () => {
  it('reads "Save & Email" while the address is not saved', () => {
    renderDialog();
    fireEvent.change(screen.getByLabelText("Player's Email"), { target: { value: 'robert@example.com' } });
    expect(screen.getByRole('button', { name: /Save & Email/ })).toBeInTheDocument();
  });

  it('does not send when saving the address fails', async () => {
    mockEq.mockResolvedValue({ error: { message: 'permission denied' } });
    renderDialog();
    fireEvent.change(screen.getByLabelText("Player's Email"), { target: { value: 'robert@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: /Save & Email/ }));
    await waitFor(() => expect(mockEq).toHaveBeenCalled());
    expect(mockSend).not.toHaveBeenCalled();
  });

  it('saves, then sends, when the save works', async () => {
    mockEq.mockResolvedValue({ error: null });
    mockSend.mockResolvedValue('sent');
    renderDialog();
    fireEvent.change(screen.getByLabelText("Player's Email"), { target: { value: 'robert@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: /Save & Email/ }));
    await waitFor(() => expect(mockSend).toHaveBeenCalledWith(expect.objectContaining({ memberId: 'p1', email: 'robert@example.com' })));
  });
});

describe('InvitePlayerModal from outside a team', () => {
  function renderNoTeam() {
    return render(
      <QueryClientProvider client={new QueryClient()}>
        <InvitePlayerModal open onOpenChange={() => {}} playerId="p1" playerName="Test Newguy" />
      </QueryClientProvider>,
    );
  }

  it('says it invites them to the organization, and Email is not grayed out', () => {
    renderNoTeam();
    fireEvent.change(screen.getByLabelText("Player's Email"), { target: { value: 'robert@example.com' } });
    expect(screen.getByText(/this invites them to your organization/)).toBeInTheDocument();
    expect(screen.queryByText(/must be sent from a team/)).toBeNull();
    expect(screen.getByRole('button', { name: /Save & Email/ })).toBeEnabled();
  });

  it('sends with no team, from me', async () => {
    mockEq.mockResolvedValue({ error: null });
    mockSend.mockResolvedValue('sent');
    renderNoTeam();
    fireEvent.change(screen.getByLabelText("Player's Email"), { target: { value: 'robert@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: /Save & Email/ }));
    await waitFor(() => expect(mockSend).toHaveBeenCalledWith(expect.objectContaining({
      memberId: 'p1', teamId: undefined, teamName: undefined, invitedByMemberId: 'me', captainName: 'Lee Operator',
    })));
  });

  it('from a team it still sends the team and its captain', async () => {
    mockEq.mockResolvedValue({ error: null });
    mockSend.mockResolvedValue('sent');
    renderDialog();
    fireEvent.change(screen.getByLabelText("Player's Email"), { target: { value: 'robert@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: /Save & Email/ }));
    await waitFor(() => expect(mockSend).toHaveBeenCalledWith(expect.objectContaining({
      teamId: 't1', teamName: 'Pocket Pounderz', invitedByMemberId: 'c1', captainName: 'Diego Velasquez',
    })));
  });
});

describe('InvitePlayerModal Share link', () => {
  const invite = (over: object) => ({
    memberId: 'p1', status: 'pending', isExpired: false, expiresAt: null,
    createdAt: '2026-12-22T00:00:00Z', email: 'robert@example.com', token: 'tok-1', ...over,
  });
  const linkBox = () => screen.queryByDisplayValue(/claim-player|register/);

  it("is the player's personal invite link when an invite is live", () => {
    mockInvite = invite({});
    renderDialog();
    expect(linkBox()).toHaveValue(`${window.location.origin}/claim-player?claim=p1&token=tok-1`);
  });

  it('is not offered before there is an invite: it says to save the email', () => {
    renderDialog();
    expect(linkBox()).toBeNull();
    expect(screen.getByText(/Save their email first/)).toBeInTheDocument();
  });

  it('is not offered for an invite that has run out or was declined', () => {
    mockInvite = invite({ isExpired: true });
    const { unmount } = renderDialog();
    expect(linkBox()).toBeNull();
    unmount();
    mockInvite = invite({ status: 'rejected' });
    renderDialog();
    expect(linkBox()).toBeNull();
  });
});
