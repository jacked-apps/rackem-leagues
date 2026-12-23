/**
 * @fileoverview Messages pins a chat with someone whose join request waits on
 * me, labelled "Join request" (onboarding 2.2). Which chats those are comes
 * from useJoinRequestPins (mocked here; its lookup has a real-database test).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderWithProviders, screen, within } from '@/test/utils';

const mockPins = vi.fn();

vi.mock('@/api/hooks', () => ({
  useConversations: () => ({
    data: [
      { id: 'c1', title: 'Team A chat', conversationType: 'team_chat', scopeType: 'team', lastMessageAt: '2026-12-22T12:00:00Z', lastMessagePreview: 'newest', unreadCount: 0, createdAt: '2026-12-01T00:00:00Z' },
      { id: 'c2', title: 'Robert Lipham', conversationType: null, scopeType: 'none', lastMessageAt: '2026-12-22T10:00:00Z', lastMessagePreview: 'Hi! I just asked to join', unreadCount: 1, createdAt: '2026-12-22T10:00:00Z' },
    ],
    isLoading: false,
  }),
  useConversationsRealtime: () => undefined,
}));
vi.mock('@/hooks/useProfanityFilter', () => ({ useProfanityFilter: () => ({ shouldFilter: false }) }));
vi.mock('@/api/hooks/useJoinRequestPins', () => ({ useJoinRequestPins: () => mockPins() }));

import { ConversationList } from '../ConversationList';

function rows() {
  return screen.getAllByRole('button').filter((b) => b.textContent?.includes('ago'));
}

beforeEach(() => mockPins.mockReset());

describe('ConversationList join request pin', () => {
  it('a chat with a pending requester goes to the top, labelled "Join request"', () => {
    mockPins.mockReturnValue(new Map([['c2', 'm9']]));
    renderWithProviders(<ConversationList userId="me" selectedConversationId={null} onSelectConversation={vi.fn()} />);

    const [first, second] = rows();
    expect(within(first).getByText('Robert Lipham')).toBeInTheDocument();
    expect(within(first).getByText('Join request')).toBeInTheDocument();
    expect(within(second).getByText('Team A chat')).toBeInTheDocument();
    expect(within(second).queryByText('Join request')).toBeNull();
  });

  it('with nothing pending the list keeps its usual order and no label', () => {
    mockPins.mockReturnValue(new Map());
    renderWithProviders(<ConversationList userId="me" selectedConversationId={null} onSelectConversation={vi.fn()} />);

    expect(within(rows()[0]).getByText('Team A chat')).toBeInTheDocument();
    expect(screen.queryByText('Join request')).toBeNull();
  });
});
