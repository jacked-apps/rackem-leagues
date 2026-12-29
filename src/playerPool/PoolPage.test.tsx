/**
 * @fileoverview Tests for an organization's Player Pool page: unknown pool,
 * signed-out sign-in, one-tap "Add me" (the link token goes along so the
 * player counts as "invited"), the "Great! You're in" step whose button
 * messages the league operators with whatever was picked (nothing else saves
 * it), the in-pool view (message the league operator in the same chat, or
 * leave), the organization summary, and the header's Back link (to the
 * search, else Find a League, else Home).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { PoolPage } from './PoolPage';
import type { PublicPlayerPool } from './types';

const joinMutate = vi.fn();
const leaveMutate = vi.fn();
const helloMutate = vi.fn();
const toastSuccess = vi.fn();
const toastError = vi.fn();
let pool: PublicPlayerPool | null;
let loggedIn = true;
let member: object | null = { id: 'm1' };

// The header is the page's way back: render its title and back link.
vi.mock('@/components/PageHeader', () => ({
  PageHeader: ({ title, backTo, backLabel }: { title: string; backTo: string; backLabel: string }) =>
    <header><h1>{title}</h1><a href={backTo}>{backLabel}</a></header>,
}));
vi.mock('@/lib/toast', () => ({ toast: { success: (m: string) => toastSuccess(m), error: (m: string) => toastError(m) } }));
vi.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({ invalidateQueries: vi.fn() }) }));
vi.mock('@/context/useUser', () => ({ useUser: () => ({ isLoggedIn: loggedIn }) }));
vi.mock('@/api/hooks/useUserProfile', () => ({ useUserProfile: () => ({ member, loading: false }) }));
vi.mock('@/api/hooks/usePlayerPool', () => ({
  usePublicPlayerPool: () => ({ data: pool, isLoading: false }),
  useJoinPlayerPool: () => ({ mutate: joinMutate, isPending: false }),
  useLeavePlayerPool: () => ({ mutate: leaveMutate, isPending: false }),
  useSendPlayerPoolHello: () => ({ mutate: helloMutate, isPending: false }),
}));
vi.mock('@/login/InlineEmailSignIn', () => ({ InlineEmailSignIn: ({ title }: { title: string }) => <p>{title}</p> }));
vi.mock('@/profile/complete/CompleteProfileForm', () => ({ CompleteProfileForm: () => <p>profile form</p> }));

const BASE: PublicPlayerPool = {
  pool_id: 'pool-1', via_link: true, owner_name: 'Valley League', city: 'Mesa', state: 'AZ',
  operators: ['Mike Smith'], venues: [{ name: "Sam's Billiards", city: 'Mesa' }],
  leagues: [{ id: 'lg-1', day_of_week: 'sunday', game_type: 'nine_ball', division: null }], me: null,
};

/** In the pool, "I joined" message already sent to chat conv-1. */
const ME: NonNullable<PublicPlayerPool['me']> = {
  opted_out: false, in_pool: true, hello_sent: true, hello_conversation_id: 'conv-1',
};

function renderAt(path: string, back?: string) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: path, state: back ? { back } : null }]}>
      <Routes>
        <Route path="/pool/:poolId" element={<PoolPage />} />
        <Route path="/pool/join/:token" element={<PoolPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('PoolPage', () => {
  beforeEach(() => {
    joinMutate.mockReset();
    leaveMutate.mockReset();
    helloMutate.mockReset();
    toastSuccess.mockReset();
    toastError.mockReset();
    pool = { ...BASE };
    loggedIn = true;
    member = { id: 'm1' };
  });

  it("has a header titled with the organization, and Back returns to the search the player came from", () => {
    renderAt("/pool/pool-1", "/find?q=mesa");
    expect(screen.getByRole("heading", { name: "Valley League" })).toBeTruthy();
    expect(screen.getByText("Find a League").getAttribute("href")).toBe("/find?q=mesa");
  });

  it('Back returns to My Teams when opened from its organization heading', () => {
    renderAt("/pool/pool-1", "/my-teams");
    expect(screen.getByText("My Teams").getAttribute("href")).toBe("/my-teams");
  });

  it("Back goes to Find a League when opened directly, and Home when opened from the LO's link", () => {
    const { unmount } = renderAt("/pool/pool-1");
    expect(screen.getByText("Find a League").getAttribute("href")).toBe("/find");
    unmount();
    renderAt("/pool/join/tok-9");
    expect(screen.getByText("Home").getAttribute("href")).toBe("/");
  });

  it('says the page is not available for an unknown or closed pool', () => {
    pool = null;
    renderAt('/pool/nope');
    expect(screen.getByText("This page isn't available")).toBeTruthy();
  });

  it('shows the organization, its leagues and venue, and asks a signed-out visitor to sign in', () => {
    loggedIn = false;
    renderAt('/pool/pool-1');
    expect(screen.getByText('Valley League')).toBeTruthy();
    expect(screen.getByText('Mesa, AZ · Run by Mike Smith')).toBeTruthy();
    expect(screen.getByText('Sunday · 9-ball')).toBeTruthy();
    expect(screen.getByText("Sam's Billiards, Mesa")).toBeTruthy();
    expect(screen.getByText('Join the Player Pool')).toBeTruthy();  });

  it('says no leagues are running (without promising any) when the organization has none', () => {
    pool = { ...BASE, leagues: [] };
    renderAt('/pool/pool-1');
    expect(screen.getByText(/No leagues running right now/)).toBeTruthy();
    expect(screen.queryByText(/coming soon/i)).toBeNull();
  });

  it('adds a signed-in player to the pool with one tap, sending the link token', () => {
    renderAt('/pool/join/tok-9');
    fireEvent.click(screen.getByRole('button', { name: 'Add me to the pool' }));
    expect(joinMutate).toHaveBeenCalledWith({ poolId: 'pool-1', token: 'tok-9' }, expect.anything());
  });

  it('once in, says so, names the league operator, and offers "Just tell them I\'m here" until something is picked', () => {
    pool = { ...BASE, me: { ...ME, hello_sent: false } };
    renderAt('/pool/pool-1');
    expect(screen.getByText("Great! You're in the Valley League Player Pool.")).toBeTruthy();
    expect(screen.getByText("We're letting Mike Smith know you joined. Can we tell them what you're interested in?")).toBeTruthy();
    expect(screen.getByRole('button', { name: "Just tell them I'm here" })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Tuesday' }));
    expect(screen.getByRole('button', { name: 'Send' })).toBeTruthy();
  });

  it('Send messages the league operators with the leagues, games and note picked (nothing else is saved)', () => {
    pool = { ...BASE, me: { ...ME, hello_sent: false } };
    renderAt('/pool/pool-1');
    fireEvent.click(screen.getByLabelText('Sunday 9-ball'));
    fireEvent.click(within(screen.getByRole('group', { name: 'Games' })).getByRole('button', { name: 'Any' }));
    fireEvent.change(screen.getByLabelText('Note to the league operator'), { target: { value: ' with my wife ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(helloMutate).toHaveBeenCalledWith({
      poolId: 'pool-1',
      answers: { leagueIds: ['lg-1'], nights: [], games: ['eight_ball', 'nine_ball', 'ten_ball'], lookingFor: null, note: 'with my wife' },
    }, expect.anything());
    expect(joinMutate).not.toHaveBeenCalled();
  });

  it('"Just tell them I\'m here" with nothing picked still messages the league operators', () => {
    pool = { ...BASE, me: { ...ME, hello_sent: false } };
    renderAt('/pool/pool-1');
    fireEvent.click(screen.getByRole('button', { name: "Just tell them I'm here" }));
    expect(helloMutate).toHaveBeenCalledWith({
      poolId: 'pool-1', answers: { leagueIds: [], nights: [], games: [], lookingFor: null, note: '' },
    }, expect.anything());
  });

  it('once the message has gone, offers to message the league operator in that same chat, or leave', () => {
    pool = { ...BASE, me: { ...ME } };
    renderAt('/pool/pool-1');
    expect(screen.getByText("You're in the Valley League Player Pool")).toBeTruthy();
    expect(screen.queryByText("Great! You're in the Valley League Player Pool.")).toBeNull();
    expect(screen.getByRole('link', { name: 'Message Mike Smith' }).getAttribute('href')).toBe('/messages/conv-1');
    fireEvent.click(screen.getByRole('button', { name: 'Leave Valley League' }));
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(leaveMutate).toHaveBeenCalledWith('pool-1', expect.anything());
  });

  it('has no Message button when there was no league operator to send to', () => {
    pool = { ...BASE, me: { ...ME, hello_conversation_id: null } };
    renderAt('/pool/pool-1');
    expect(screen.queryByRole('link', { name: /Message/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Leave Valley League' })).toBeTruthy();
  });

  it('sends a signed-in person with no profile to the profile form', () => {
    member = null;
    renderAt('/pool/pool-1');
    expect(screen.getByText('profile form')).toBeTruthy();
  });

  it('says "you left" only when leaving went through; a refusal or no connection says to try again', () => {
    pool = { ...BASE, me: { ...ME } };
    renderAt('/pool/pool-1');
    fireEvent.click(screen.getByRole('button', { name: 'Leave Valley League' }));
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    const handlers = leaveMutate.mock.calls[0][1];
    handlers.onSuccess({ ok: false, reason: 'not_signed_in' });
    expect(toastSuccess).not.toHaveBeenCalled();
    handlers.onError(new Error('offline'));
    expect(toastError).toHaveBeenCalledTimes(2);
    handlers.onSuccess({ ok: true, reason: 'left' });
    expect(toastSuccess).toHaveBeenCalledWith('You left Valley League.');
    // A captain refused by the database (e.g. made captain since the page loaded).
    handlers.onSuccess({ ok: false, reason: 'captain', teams: 'Sharks' });
    expect(toastError).toHaveBeenLastCalledWith("You're the captain of Sharks. Talk to your league operator before you leave.");
  });

  // Ed 2026-12-28: leaving the pool means leaving the organization.
  it('the leave confirm names the teams it takes them off; nothing happens until they confirm', () => {
    pool = { ...BASE, me: { ...ME, belongs: true, share_token: 'tok-9', current_teams: [
      { team_name: 'Rack Pack', is_captain: false }, { team_name: 'Sharks', is_captain: false }] } };
    renderAt('/pool/pool-1');
    fireEvent.click(screen.getByRole('button', { name: 'Leave Valley League' }));
    expect(screen.getByText(/You'll be taken off Rack Pack, Sharks\. Your past games and stats stay yours\./)).toBeTruthy();
    expect(leaveMutate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Stay' }));
    expect(leaveMutate).not.toHaveBeenCalled();
  });

  it('a captain gets no Leave button, and is told to talk to the league operator', () => {
    pool = { ...BASE, me: { ...ME, belongs: true, share_token: 'tok-9', current_teams: [{ team_name: 'Sharks', is_captain: true }] } };
    renderAt('/pool/pool-1');
    expect(screen.queryByRole('button', { name: 'Leave Valley League' })).toBeNull();
    expect(screen.getByText(/You're the captain of Sharks, so you can't leave Valley League here\./)).toBeTruthy();
  });
  // Ed 2026-12-28: a team player (or the organization's staff) is known here.
  it('someone who plays here sees they are part of it and the QR code to share, with nothing to join', () => {
    pool = { ...BASE, via_link: false, me: { ...ME, hello_sent: false, belongs: true, is_staff: false, share_token: 'tok-9' } };
    renderAt('/pool/pool-1', '/my-teams');
    expect(screen.getByText("You're part of Valley League")).toBeTruthy();
    expect(screen.getByText(/You play here, so you're in the Valley League Player Pool already\./)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Add me to the pool' })).toBeNull();
    expect(screen.queryByRole('button', { name: "Just tell them I'm here" })).toBeNull();
    expect(screen.getByDisplayValue(`${window.location.origin}/pool/join/tok-9`)).toBeTruthy();
  });

  it('staff are told they help run it', () => {
    pool = { ...BASE, me: { opted_out: false, in_pool: false, hello_sent: false, hello_conversation_id: null, belongs: true, is_staff: true, share_token: 'tok-9' } };
    renderAt('/pool/pool-1');
    expect(screen.getByText(/You help run Valley League\./)).toBeTruthy();
  });

  it('a team player who removed themselves is not treated as in it', () => {
    pool = { ...BASE, me: { ...ME, in_pool: false, opted_out: true, belongs: true, share_token: 'tok-9' } };
    renderAt('/pool/pool-1');
    expect(screen.queryByText("You're part of Valley League")).toBeNull();
    expect(screen.getByRole('button', { name: 'Add me to the pool' })).toBeTruthy();
  });
});
