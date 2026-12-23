/**
 * @fileoverview The email invite's front door (ClaimInvitePage), onboarding
 * overhaul 2.1 (Ed 2026-12-22): the link signs them in with one tap (only when
 * they press Continue), a used link falls back to the sign-in box already
 * holding their email, and a brand-new person gets the profile form with the
 * placeholder's names filled in. Since Ed 2026-12-23 the first screen shows
 * the whole invite with Accept and join / This isn't me.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const mockUseUser = vi.fn();
const mockUseUserProfile = vi.fn();
const mockFetchInvite = vi.fn();
const mockSignIn = vi.fn();

vi.mock('@/context/useUser', () => ({ useUser: () => mockUseUser() }));
vi.mock('@/api/hooks/useUserProfile', () => ({ useUserProfile: () => mockUseUserProfile() }));
vi.mock('@/api/queries/inviteDetails', () => ({ fetchInviteDetails: (t: string) => mockFetchInvite(t) }));
vi.mock('@/login/passwordlessAuth', () => ({
  signInWithEmailLink: (h: string, t: string) => mockSignIn(h, t),
  requestEmailCode: vi.fn(),
}));
const mockDecline = vi.fn();
vi.mock('@/api/mutations/declineInviteFromEmail', () => ({
  DeclineError: class DeclineError extends Error {},
  declineInviteFromEmail: (i: unknown) => mockDecline(i),
}));
vi.mock('@/login/ClaimPlayer', () => ({ ClaimPlayer: () => <div>claim-screen</div> }));

import { ClaimInvitePage } from './ClaimInvitePage';

const INVITE = {
  isValid: true, errorMessage: null, firstName: 'Robert', lastName: 'Lipham',
  teamName: 'Pocket Pounderz', captainName: 'Diego Velasquez', email: 'robert@example.com',
  organizationName: 'Valley League', nickname: null, venueName: null, venueCity: null, venueState: null,
  seasonName: null, leagueName: null,
};
const setUser = vi.fn();
const setIsLoggedIn = vi.fn();

function renderAt(url: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[url]}>
        <Routes><Route path="/claim-player" element={<ClaimInvitePage />} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
const WITH_KEY = '/claim-player?claim=m1&token=t1&th=hash1&tt=signup';

beforeEach(() => {
  vi.clearAllMocks();
  mockUseUser.mockReturnValue({ isLoggedIn: false, loading: false, setUser, setIsLoggedIn });
  mockUseUserProfile.mockReturnValue({ member: null, loading: false });
  mockFetchInvite.mockResolvedValue(INVITE);
});

describe('ClaimInvitePage', () => {
  it('greets them by name and signs in only when they press Accept and join', async () => {
    mockSignIn.mockResolvedValue({ user: { id: 'u1' }, session: {} });
    renderAt(WITH_KEY);
    expect(await screen.findByText('Hi Robert!')).toBeInTheDocument();
    expect(screen.getByText(/Diego Velasquez invited you to join Pocket Pounderz/)).toBeInTheDocument();
    // Opening the page (what a mail scanner does) must not use the one-time key.
    expect(mockSignIn).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Accept and join' }));
    await waitFor(() => expect(mockSignIn).toHaveBeenCalledWith('hash1', 'signup'));
    expect(setIsLoggedIn).toHaveBeenCalledWith(true);
  });

  it('an invite with no team names the organization (onboarding 2.5)', async () => {
    mockFetchInvite.mockResolvedValue({ ...INVITE, teamName: null, captainName: 'Lee Operator', organizationName: 'Valley League' });
    renderAt(WITH_KEY);
    expect(await screen.findByText("Lee Operator invited you to play with Valley League on Rack'em Leagues.")).toBeInTheDocument();
  });

  it('a used link falls back to the sign-in box with their email filled in', async () => {
    mockSignIn.mockRejectedValue(new Error('Email link is invalid or has expired'));
    renderAt(WITH_KEY);
    fireEvent.click(await screen.findByRole('button', { name: 'Accept and join' }));
    expect(await screen.findByText(/expired or was already used/)).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveValue('robert@example.com');
  });

  it('shows the whole invite: venue, city, season, organization, and the nickname to confirm', async () => {
    mockFetchInvite.mockResolvedValue({
      ...INVITE, nickname: 'Rob', venueName: "Sharkey's", venueCity: 'Tulsa', venueState: 'OK', seasonName: 'Spring 2027',
    });
    renderAt(WITH_KEY);
    expect(await screen.findByText(
      "Diego Velasquez invited you to join Pocket Pounderz out of Sharkey's in Tulsa, OK. It's for Spring 2027 in Valley League.",
    )).toBeInTheDocument();
    expect(screen.getByText(
      'Please confirm you are Robert "Rob" Lipham and want to join this team. You can fix any spelling in your name next.',
    )).toBeInTheDocument();
  });

  it("This isn't me declines with the email's key, never signs in here, and says thanks", async () => {
    mockDecline.mockResolvedValue(undefined);
    renderAt(WITH_KEY);
    fireEvent.click(await screen.findByRole('button', { name: "This isn't me" }));
    expect(await screen.findByText('Thanks for letting us know')).toBeInTheDocument();
    expect(mockDecline).toHaveBeenCalledWith({ token: 't1', keyHash: 'hash1', keyType: 'signup' });
    expect(mockSignIn).not.toHaveBeenCalled();
    expect(setIsLoggedIn).not.toHaveBeenCalled();
  });

  it('a used-up invite says so instead of offering sign-in', async () => {
    mockFetchInvite.mockResolvedValue({ ...INVITE, isValid: false, errorMessage: 'This invite has already been used', email: null });
    renderAt(WITH_KEY);
    expect(await screen.findByText(/This invite has already been used/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Accept and join' })).toBeNull();
  });

  it('a new person gets the profile form with the placeholder names filled in', async () => {
    mockUseUser.mockReturnValue({ isLoggedIn: true, loading: false, setUser, setIsLoggedIn });
    renderAt('/claim-player?claim=m1&token=t1');
    expect(await screen.findByLabelText(/First Name/)).toHaveValue('Robert');
    expect(screen.getByLabelText(/Last Name/)).toHaveValue('Lipham');
  });

  it('someone with a profile goes straight to the claim screen', async () => {
    mockUseUser.mockReturnValue({ isLoggedIn: true, loading: false, setUser, setIsLoggedIn });
    mockUseUserProfile.mockReturnValue({ member: { id: 'me' }, loading: false });
    renderAt('/claim-player?claim=m1&token=t1');
    expect(await screen.findByText('claim-screen')).toBeInTheDocument();
  });
});
