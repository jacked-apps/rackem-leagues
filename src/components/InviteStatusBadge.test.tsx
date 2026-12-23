/**
 * @fileoverview InviteStatusBadge says what happened in words (Ed is
 * colorblind: never colour alone), including a declined invite and one about
 * to run out (onboarding 3.2).
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { InviteStatusBadge } from './InviteStatusBadge';
import type { InviteStatus } from '@/api/hooks/useInviteStatuses';

const status = (s: InviteStatus['status'], isExpired = false): InviteStatus => ({
  memberId: 'm', status: s, isExpired, expiresAt: null, createdAt: '2026-12-22', email: 'x@example.com',
});

describe('InviteStatusBadge', () => {
  it('a declined invite reads "Declined", not "Invited"', () => {
    render(<InviteStatusBadge status={status('rejected')} />);
    expect(screen.getByText('Declined')).toBeTruthy();
    expect(screen.queryByText('Invited')).toBeNull();
  });

  it('pending reads "Invited"; expired reads "Expired"', () => {
    const { rerender } = render(<InviteStatusBadge status={status('pending')} />);
    expect(screen.getByText('Invited')).toBeTruthy();
    rerender(<InviteStatusBadge status={status('pending', true)} />);
    expect(screen.getByText('Expired')).toBeTruthy();
  });

  it('a pending invite in its last 2 days says so instead of "Invited"', () => {
    const soon = { ...status('pending'), expiresAt: new Date(Date.now() + 30 * 3_600_000).toISOString() };
    const { rerender } = render(<InviteStatusBadge status={soon} />);
    expect(screen.getByText('Expires in 2 days')).toBeTruthy();
    expect(screen.queryByText('Invited')).toBeNull();
    const fresh = { ...status('pending'), expiresAt: new Date(Date.now() + 6 * 86_400_000).toISOString() };
    rerender(<InviteStatusBadge status={fresh} />);
    expect(screen.getByText('Invited')).toBeTruthy();
  });

  it('shows nothing for a claimed invite or no invite', () => {
    const { container, rerender } = render(<InviteStatusBadge status={status('claimed')} />);
    expect(container.textContent).toBe('');
    rerender(<InviteStatusBadge status={null} />);
    expect(container.textContent).toBe('');
  });
});
