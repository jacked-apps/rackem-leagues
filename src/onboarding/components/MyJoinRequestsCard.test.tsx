/**
 * @fileoverview "Waiting for approval" on My Teams (Ed 2026-12-27): a player
 * who asked to join sees it's waiting, can message the captain or cancel; a
 * turned-down request says so once.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderWithProviders, screen, fireEvent, waitFor } from '@/test/utils';
import type { MyJoinRequest } from '@/api/queries/myJoinRequests';

const fetchMine = vi.fn();
const cancel = vi.fn();
const ack = vi.fn();
vi.mock('@/api/queries/myJoinRequests', () => ({
  fetchMyJoinRequests: () => fetchMine(),
  cancelMyJoinRequest: (id: string) => cancel(id),
}));
vi.mock('@/api/queries/teamJoin', () => ({ acknowledgeJoinRequest: (id: string) => ack(id) }));
vi.mock('@/context/useUser', () => ({ useUser: () => ({ user: { id: 'u1' }, isLoggedIn: true }) }));
vi.mock('@/api/hooks', () => ({ useMemberId: () => 'me' }));
const openChat = vi.fn();
vi.mock('@/api/mutations/conversations', () => ({ createOrOpenConversation: (a: unknown) => openChat(a) }));

import { MyJoinRequestsCard } from './MyJoinRequestsCard';

const WAITING: MyJoinRequest = {
  requestId: 'r1', status: 'pending', createdAt: '2026-12-27T18:00:00Z', teamId: 't1', teamName: "Mikey's Mayhem",
  leagueName: 'Tuesday 8-Ball', captainMemberId: 'cap', captainName: 'Ed Poplet', captainHasAccount: true,
};

describe('MyJoinRequestsCard', () => {
  beforeEach(() => vi.clearAllMocks());

  it('says the request is waiting, on which team, for whom', async () => {
    fetchMine.mockResolvedValue([WAITING]);
    renderWithProviders(<MyJoinRequestsCard />);
    expect(await screen.findByText("Waiting for approval: Mikey's Mayhem")).toBeInTheDocument();
    expect(screen.getByText(/Ed Poplet will look at it soon/)).toBeInTheDocument();
  });

  it('Message opens a chat with the captain', async () => {
    fetchMine.mockResolvedValue([WAITING]);
    openChat.mockResolvedValue({ conversationId: 'c9' });
    renderWithProviders(<MyJoinRequestsCard />, { initialRoute: '/my-teams' });
    fireEvent.click(await screen.findByRole('button', { name: 'Message Ed Poplet' }));
    await waitFor(() => expect(window.location.pathname).toBe('/messages/c9'));
    expect(openChat).toHaveBeenCalledWith({ userId1: 'me', userId2: 'cap' });
  });

  it('no Message button while the captain is a placeholder', async () => {
    fetchMine.mockResolvedValue([{ ...WAITING, captainHasAccount: false }]);
    renderWithProviders(<MyJoinRequestsCard />);
    await screen.findByText("Waiting for approval: Mikey's Mayhem");
    expect(screen.queryByRole('button', { name: /^Message/ })).toBeNull();
  });

  it('Cancel request takes it back', async () => {
    fetchMine.mockResolvedValue([WAITING]);
    cancel.mockResolvedValue(true);
    renderWithProviders(<MyJoinRequestsCard />);
    fireEvent.click(await screen.findByRole('button', { name: 'Cancel request' }));
    await waitFor(() => expect(cancel).toHaveBeenCalledWith('r1'));
  });

  it('a turned-down request says so, and OK dismisses it', async () => {
    fetchMine.mockResolvedValue([{ ...WAITING, status: 'rejected' }]);
    ack.mockResolvedValue(undefined);
    renderWithProviders(<MyJoinRequestsCard />);
    expect(await screen.findByText("Not added to Mikey's Mayhem this time")).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'OK' }));
    await waitFor(() => expect(ack).toHaveBeenCalledWith('r1'));
  });

  it('nothing at all when there are no requests', async () => {
    fetchMine.mockResolvedValue([]);
    const { container } = renderWithProviders(<MyJoinRequestsCard />);
    await waitFor(() => expect(fetchMine).toHaveBeenCalled());
    expect(container.textContent).toBe('');
  });
});
