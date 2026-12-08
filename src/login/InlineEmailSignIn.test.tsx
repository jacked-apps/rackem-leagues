/**
 * @fileoverview Tests for the in-page sign-in card (Player Pool page and team
 * join link): it tells a new person this is a quick registration, and its info
 * button explains the steps (code, a few details, signed in and brought back).
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { InlineEmailSignIn } from './InlineEmailSignIn';

vi.mock('@/context/useUser', () => ({ useUser: () => ({ setUser: vi.fn(), setIsLoggedIn: vi.fn() }) }));
vi.mock('@/login/passwordlessAuth', () => ({ requestEmailCode: vi.fn() }));

function renderCard() {
  return render(<MemoryRouter><InlineEmailSignIn title="Join the Player Pool" returnPath="/pool/p1" /></MemoryRouter>);
}

describe('InlineEmailSignIn', () => {
  it('says plainly that a new person is doing a quick registration', () => {
    renderCard();
    expect(screen.getByText('New here? Enter your email for our quick registration.')).toBeTruthy();
  });

  it('explains the quick registration steps behind the info button', () => {
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: /quick registration/i }));
    expect(screen.getByText('We email you a code. No password needed.')).toBeTruthy();
    expect(screen.getByText('Fill in a few details: your name, city and state.')).toBeTruthy();
    expect(screen.getByText('We sign you in and bring you right back here.')).toBeTruthy();
    expect(screen.getByText('Already registered? The same box signs you in.')).toBeTruthy();
  });
});
