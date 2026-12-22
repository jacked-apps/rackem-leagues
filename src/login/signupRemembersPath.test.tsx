/**
 * @fileoverview Creating an account remembers where you were headed.
 *
 * Rule (Ed, 2026-11-19): a visitor who taps Start Application, then chooses
 * Create account instead of Sign in, lands on the application once the new
 * account is ready — not on the default page. The path is carried as
 * `?redirect`:
 *   Create account → /login?new=1&redirect=… (the emailed code creates the
 *     account; the password sign-up page was retired 2026-12-22)
 *   Old /register links → forwarded to that, keeping ?redirect; an old
 *     invite link (?claim + ?token) → the invite page
 *   Login → Google / Facebook return there
 *   Complete Profile (a brand-new account has no profile yet) → goes there
 *     after the profile is saved
 * Unsafe values (another site) are dropped — the open-redirect guard.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { UserContext } from '@/context/UserContext';

const signInWithOAuth = vi.fn();
vi.mock('../supabaseClient', () => ({
  supabase: { auth: { signInWithOAuth: (...a: unknown[]) => signInWithOAuth(...a), resend: vi.fn() } },
}));
vi.mock('../config/featureFlags', () => ({ PASSWORDLESS_SIGN_IN_ENABLED: false }));

// Complete Profile: capture where the submission hook was told to go.
const submissionArgs = vi.fn();
vi.mock('@/profile/complete/useShortProfileSubmission', () => ({
  useShortProfileSubmission: (args: unknown) => {
    submissionArgs(args);
    return { handleSubmit: vi.fn() };
  },
}));

import { registerForwardPath } from './registerForwardPath';
import { Login } from './Login';
import { CompleteProfileForm } from '@/profile/complete/CompleteProfileForm';

const APP = '/league-operator-application';
const ORIGIN = window.location.origin;

function renderAt(route: string, ui: React.ReactNode) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <UserContext.Provider
        value={{ isLoggedIn: false, user: null, loading: false, logout: () => {}, setUser: () => {}, setIsLoggedIn: () => {} }}
      >
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </UserContext.Provider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  signInWithOAuth.mockReset().mockResolvedValue({ error: null });
  submissionArgs.mockReset();
});

describe('Create account keeps ?redirect', () => {
  it('signing up through Google returns to the page they were headed to', async () => {
    renderAt(`/login?new=1&redirect=${encodeURIComponent(APP)}`, <Login />);
    fireEvent.click(screen.getByRole('button', { name: /google/i }));
    await waitFor(() => expect(signInWithOAuth).toHaveBeenCalled());
    expect(signInWithOAuth.mock.calls[0][0].options.redirectTo).toBe(`${ORIGIN}${APP}`);
  });

  it('an unsafe redirect (another site) is dropped', async () => {
    renderAt(`/login?new=1&redirect=${encodeURIComponent('//evil.example')}`, <Login />);
    fireEvent.click(screen.getByRole('button', { name: /google/i }));
    await waitFor(() => expect(signInWithOAuth).toHaveBeenCalled());
    expect(signInWithOAuth.mock.calls[0][0].options.redirectTo).toBe(`${ORIGIN}/my-teams`);
  });

  it('?new=1 words the page for a newcomer', () => {
    renderAt('/login?new=1', <Login />);
    expect(screen.getByText("Create your Rack'em account")).toBeInTheDocument();
  });

  it('plain /login says sign in, and has no Register link any more', () => {
    renderAt('/login', <Login />);
    expect(screen.getByText("Sign in to Rack'em")).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Register' })).toBeNull();
  });
});

describe('old /register links are forwarded', () => {
  const fwd = (q: string) => registerForwardPath(new URLSearchParams(q));

  it('an old invite email (claim + token) opens the invite page', () => {
    expect(fwd('claim=m1&token=t1')).toBe('/claim-player?claim=m1&token=t1');
  });

  it('a claim WITHOUT a token is plain sign-up (it used to take over the placeholder)', () => {
    expect(fwd('claim=m1')).toBe('/login?new=1');
  });

  it('keeps where they were headed', () => {
    expect(fwd(`redirect=${encodeURIComponent(APP)}`)).toBe(`/login?new=1&redirect=${encodeURIComponent(APP)}`);
  });

  it('plain /register → sign-up wording', () => {
    expect(fwd('')).toBe('/login?new=1');
  });
});

describe('Complete Profile honors ?redirect', () => {
  it('after the profile is saved it goes where the new member was headed', () => {
    renderAt(`/complete-profile?redirect=${encodeURIComponent(APP)}`, <CompleteProfileForm />);
    expect(submissionArgs.mock.calls.at(-1)?.[0]).toMatchObject({ redirectTo: APP });
  });

  it('an explicit redirectTo prop (join flow) still wins', () => {
    renderAt(`/complete-profile?redirect=${encodeURIComponent(APP)}`, <CompleteProfileForm redirectTo="/join/abc" />);
    expect(submissionArgs.mock.calls.at(-1)?.[0]).toMatchObject({ redirectTo: '/join/abc' });
  });
});
