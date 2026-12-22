/**
 * @fileoverview InviteStatusBadge says what happened in words (Ed is
 * colorblind: never colour alone), including a declined invite.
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

  it('shows nothing for a claimed invite or no invite', () => {
    const { container, rerender } = render(<InviteStatusBadge status={status('claimed')} />);
    expect(container.textContent).toBe('');
    rerender(<InviteStatusBadge status={null} />);
    expect(container.textContent).toBe('');
  });
});
