/**
 * @fileoverview Invite a Friend (Ed 2026-12-22): every organization the
 * player belongs to gets its own invite (message, link, QR); with none, the
 * page points to Find a League. Also checks the invite message itself.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderWithProviders, screen } from '@/test/utils';

const hooks = vi.hoisted(() => ({ pools: undefined as unknown, shared: [] as Array<Record<string, unknown>> }));
vi.mock('@/api/hooks', () => ({ useMemberId: () => 'me' }));
vi.mock('@/api/hooks/usePlayerPool', () => ({
  useMyInvitePools: () => ({ data: hooks.pools, isLoading: false, isError: false }),
}));
vi.mock('@/components/PageHeader', () => ({ PageHeader: ({ title }: { title: string }) => <h1>{title}</h1> }));
vi.mock('@/components/invite', () => ({
  ShareLinkSection: (props: Record<string, unknown>) => {
    hooks.shared.push(props);
    return <p>share {String(props.registrationLink)}</p>;
  },
}));

import { InviteFriendPage } from './InviteFriendPage';

beforeEach(() => { hooks.shared = []; });

describe('InviteFriendPage', () => {
  it('one invite per organization I belong to, each with its own pool link and message', () => {
    hooks.pools = [
      { poolId: 'p1', organizationId: 'o1', organizationName: 'Valley League', joinToken: 'tok-1' },
      { poolId: 'p2', organizationId: 'o2', organizationName: 'Desert 8-Ball', joinToken: 'tok-2' },
    ];
    renderWithProviders(<InviteFriendPage />);

    expect(screen.getByText('Valley League')).toBeInTheDocument();
    expect(screen.getByText('Desert 8-Ball')).toBeInTheDocument();
    const link1 = `${window.location.origin}/pool/join/tok-1`;
    expect(hooks.shared).toEqual([
      expect.objectContaining({
        registrationLink: link1,
        shareMessage: `Want to play pool with Valley League? Tap to join our Player Pool and tell us which nights you can play: ${link1}`,
      }),
      expect.objectContaining({ registrationLink: `${window.location.origin}/pool/join/tok-2` }),
    ]);
  });

  it('no organization yet: says so and offers Find a league', () => {
    hooks.pools = [];
    renderWithProviders(<InviteFriendPage />);
    expect(screen.getByText(/not part of an organization yet/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Find a league' })).toHaveAttribute('href', '/find');
    expect(hooks.shared).toEqual([]);
  });
});
