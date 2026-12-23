/**
 * @fileoverview The sign-in code box accepts the whole code the email has.
 * The code's length is a per-project Supabase setting (Email OTP Length,
 * 6-10 digits). Staging sent 8 digits while the box stopped at 6, so nobody
 * could sign in by code there (Ed 2026-12-23).
 */

import { describe, it, expect, vi } from 'vitest';
import { renderWithProviders, screen, userEvent } from '@/test/utils';

const verify = vi.fn();
vi.mock('./passwordlessAuth', () => ({
  requestEmailCode: vi.fn(),
  verifyEmailCode: (email: string, code: string) => verify(email, code),
}));

import { EmailCodeStep } from './EmailCodeStep';

describe('EmailCodeStep', () => {
  it('takes an 8-digit code whole and verifies it', async () => {
    verify.mockResolvedValue({ user: null, session: null });
    const user = userEvent.setup();
    renderWithProviders(<EmailCodeStep email="ed@example.com" onBack={vi.fn()} onAuthenticated={vi.fn()} />);
    const box = screen.getByLabelText('Enter the code');
    await user.type(box, '12345678');
    expect(box).toHaveValue('12345678');
    await user.click(screen.getByRole('button', { name: /verify|sign in|continue/i }));
    expect(verify).toHaveBeenCalledWith('ed@example.com', '12345678');
  });

  it('does not promise a 6-digit code', () => {
    renderWithProviders(<EmailCodeStep email="ed@example.com" onBack={vi.fn()} onAuthenticated={vi.fn()} />);
    expect(screen.getByText(/We emailed a sign-in code to/)).toBeTruthy();
    expect(screen.queryByText(/6-digit/)).toBeNull();
  });
});
