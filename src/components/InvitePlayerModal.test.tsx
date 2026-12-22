/**
 * @fileoverview The invite dialog's Email button (Ed 2026-12-22): it reads
 * "Save & Email" while the typed address isn't saved (it saves it too), and
 * if that save fails it stops: no email goes out for an address that isn't
 * on the player.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const mockEq = vi.fn();
const mockSend = vi.fn();
vi.mock('@/supabaseClient', () => ({
  supabase: { from: () => ({ update: () => ({ eq: (...a: unknown[]) => mockEq(...a) }) }) },
}));
vi.mock('@/api/mutations/sendInvite', () => ({ sendInviteEmail: (p: unknown) => mockSend(p) }));
vi.mock('@/config/featureFlags', () => ({ EMAIL_INVITES_ENABLED: true }));
vi.mock('@/api/hooks', () => ({
  useInviteStatuses: () => ({ getInviteStatus: () => null, refetch: vi.fn() }),
  usePlayerTeamCount: () => ({ teamCount: 1 }),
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

beforeEach(() => vi.clearAllMocks());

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
