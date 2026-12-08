/**
 * @fileoverview Tests for an organization's Player Pool page: unknown pool,
 * signed-out sign-in, joining through the link (the token goes along so the
 * player counts as "invited"), the at-least-one-night rule, the in-pool view
 * with change / leave, the organization summary, and the header's Back link
 * (to the search the player came from, else Find a League, else Home).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { PoolPage } from './PoolPage';
import type { PublicPlayerPool } from './types';

const joinMutate = vi.fn();
const leaveMutate = vi.fn();
let pool: PublicPlayerPool | null;
let loggedIn = true;
let member: object | null = { id: 'm1' };

// The header is the page's way back: render its title and back link.
vi.mock('@/components/PageHeader', () => ({
  PageHeader: ({ title, backTo, backLabel }: { title: string; backTo: string; backLabel: string }) =>
    <header><h1>{title}</h1><a href={backTo}>{backLabel}</a></header>,
}));
vi.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({ invalidateQueries: vi.fn() }) }));
vi.mock('@/context/useUser', () => ({ useUser: () => ({ isLoggedIn: loggedIn }) }));
vi.mock('@/api/hooks/useUserProfile', () => ({ useUserProfile: () => ({ member, loading: false }) }));
vi.mock('@/api/hooks/usePlayerPool', () => ({
  usePublicPlayerPool: () => ({ data: pool, isLoading: false }),
  useJoinPlayerPool: () => ({ mutate: joinMutate, isPending: false }),
  useLeavePlayerPool: () => ({ mutate: leaveMutate, isPending: false }),
}));
vi.mock('@/login/InlineEmailSignIn', () => ({ InlineEmailSignIn: ({ title }: { title: string }) => <p>{title}</p> }));
vi.mock('@/profile/complete/CompleteProfileForm', () => ({ CompleteProfileForm: () => <p>profile form</p> }));

const BASE: PublicPlayerPool = {
  pool_id: 'pool-1', via_link: true, owner_name: 'Valley League', city: 'Mesa', state: 'AZ',
  operators: ['Mike Smith'], venues: [{ name: "Sam's Billiards", city: 'Mesa' }],
  leagues: [{ day_of_week: 'sunday', game_type: 'nine_ball' }], me: null,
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
    pool = { ...BASE };
    loggedIn = true;
    member = { id: 'm1' };
  });

  it("has a header titled with the organization, and Back returns to the search the player came from", () => {
    renderAt("/pool/pool-1", "/find?q=mesa");
    expect(screen.getByRole("heading", { name: "Valley League" })).toBeTruthy();
    expect(screen.getByText("Find a League").getAttribute("href")).toBe("/find?q=mesa");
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
    expect(screen.getByText('Sign in to join the Player Pool')).toBeTruthy();
  });

  it('says new leagues are coming when the organization has none yet', () => {
    pool = { ...BASE, leagues: [] };
    renderAt('/pool/pool-1');
    expect(screen.getByText(/New leagues coming soon/)).toBeTruthy();
  });

  it('joins through the link with the token, the nights and what they are looking for', () => {
    renderAt('/pool/join/tok-9');
    fireEvent.click(screen.getByRole('button', { name: 'Sunday' }));
    fireEvent.click(screen.getByRole('button', { name: 'Tuesday' }));
    fireEvent.click(screen.getByLabelText('I need a team'));
    fireEvent.change(screen.getByLabelText(/Anything the league operator should know/), { target: { value: ' with my wife ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add me to the pool' }));
    expect(joinMutate).toHaveBeenCalledWith(
      { poolId: 'pool-1', token: 'tok-9', nights: ['sunday', 'tuesday'], lookingFor: 'need_team', note: 'with my wife' },
      expect.anything(),
    );
  });

  it('will not join without at least one night', () => {
    renderAt('/pool/pool-1');
    fireEvent.click(screen.getByLabelText('Sub only'));
    fireEvent.click(screen.getByRole('button', { name: 'Add me to the pool' }));
    expect(screen.getByText('Pick at least one night you can play.')).toBeTruthy();
    expect(joinMutate).not.toHaveBeenCalled();
  });

  it('shows a member already in the pool their answers, and lets them leave', () => {
    pool = { ...BASE, me: { nights: ['tuesday', 'sunday'], looking_for: 'need_team', player_note: null, opted_out: false, in_pool: true } };
    renderAt('/pool/pool-1');
    expect(screen.getByText("You're in the Player Pool")).toBeTruthy();
    expect(screen.getByText('Nights: Sunday, Tuesday')).toBeTruthy();
    expect(screen.getByText('Looking for: I need a team')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remove me from this list' }));
    expect(leaveMutate).toHaveBeenCalledWith('pool-1', expect.anything());
  });

  it('sends a signed-in person with no profile to the profile form', () => {
    member = null;
    renderAt('/pool/pool-1');
    expect(screen.getByText('profile form')).toBeTruthy();
  });
});
