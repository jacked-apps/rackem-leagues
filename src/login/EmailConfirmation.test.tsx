/**
 * @fileoverview /confirm, where the sign-in emails' buttons land (onboarding
 * 2.1c). The one-time key is only used on Continue (email scanners open
 * links by themselves); afterwards the player lands where they asked for the
 * code, and a used or broken link offers a fresh code instead of a dead end.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { UserContext } from '@/context/UserContext';

const signInWithEmailLink = vi.fn();
vi.mock('./passwordlessAuth', () => ({ signInWithEmailLink: (...a: unknown[]) => signInWithEmailLink(...a) }));

import { EmailConfirmation } from './EmailConfirmation';

const ORIGIN = window.location.origin;

/** Shows the path the page navigated to. */
function Landed() {
  const loc = useLocation();
  return <p>landed {loc.pathname}{loc.search}</p>;
}

function renderAt(query: string) {
  const setUser = vi.fn();
  render(
    <UserContext.Provider
      value={{ isLoggedIn: false, user: null, loading: false, logout: () => {}, setUser, setIsLoggedIn: vi.fn() }}
    >
      <MemoryRouter initialEntries={[`/confirm?${query}`]}>
        <Routes>
          <Route path="/confirm" element={<EmailConfirmation />} />
          <Route path="*" element={<Landed />} />
        </Routes>
      </MemoryRouter>
    </UserContext.Provider>,
  );
  return { setUser };
}

const next = (path: string) => encodeURIComponent(`${ORIGIN}${path}`);

beforeEach(() => vi.clearAllMocks());

describe('EmailConfirmation (/confirm)', () => {
  it('does not use the key when the page opens, only on Continue', async () => {
    signInWithEmailLink.mockResolvedValue({ user: { id: 'u1' }, session: {} });
    const { setUser } = renderAt(`token=hash1&type=magiclink&next=${next('/claim-player?claim=m1&token=t1')}`);

    expect(signInWithEmailLink).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    await waitFor(() => expect(screen.getByText('landed /claim-player?claim=m1&token=t1')).toBeInTheDocument());
    expect(signInWithEmailLink).toHaveBeenCalledWith('hash1', 'magiclink');
    expect(setUser).toHaveBeenCalledWith({ id: 'u1' });
  });

  it('with no destination, or one on another site, lands on My Teams', async () => {
    signInWithEmailLink.mockResolvedValue({ user: { id: 'u1' }, session: {} });
    renderAt(`token=hash1&type=signup&next=${encodeURIComponent('https://evil.example/x')}`);
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(screen.getByText('landed /my-teams')).toBeInTheDocument());
    expect(signInWithEmailLink).toHaveBeenCalledWith('hash1', 'signup');
  });

  it('a used or expired link says so and offers a new code, keeping the destination', async () => {
    signInWithEmailLink.mockImplementation(async () => { throw new Error('Email link is invalid or has expired'); });
    renderAt(`token=hash1&type=magiclink&next=${next('/join/abc')}`);
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));

    await waitFor(() => expect(screen.getByText(/expired or was already used/)).toBeInTheDocument());
    expect(screen.getByRole('link', { name: 'Email me a new code' }))
      .toHaveAttribute('href', `/login?redirect=${encodeURIComponent('/join/abc')}`);
  });

  it('a link of an unknown type, or with no key, cannot be used and never calls sign-in', () => {
    renderAt('token=hash1&type=recovery');
    expect(screen.getByText("This link can't be used")).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
    expect(signInWithEmailLink).not.toHaveBeenCalled();
  });
});
