/**
 * @fileoverview Tests for usePublicPlayerPool's cache: the organization page
 * includes the signed-in person's own status ("You're in" / "Add me"), so a
 * different person on the same device must get their own copy, never the
 * last person's (code review, 2026-12-09).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ReactNode } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

let userId: string | null = 'user-a';
const fetchPublic = vi.fn();
vi.mock('@/context/useUser', () => ({ useUser: () => ({ user: userId ? { id: userId } : null }) }));
vi.mock('@/api/queries/playerPool', () => ({
  fetchPublicPlayerPool: (k: unknown) => fetchPublic(k),
  fetchOrganizationPlayerPool: vi.fn(), fetchPlayerPoolMembers: vi.fn(),
  searchPlayerPools: vi.fn(), fetchTopPlayerPools: vi.fn(),
}));

import { usePublicPlayerPool } from './usePlayerPool';

describe('usePublicPlayerPool', () => {
  beforeEach(() => {
    fetchPublic.mockReset();
    fetchPublic.mockImplementation(async () => ({ pool_id: 'pool-1', me: { who: userId } }));
    userId = 'user-a';
  });

  it('keeps a separate copy per signed-in person (and for signed out)', async () => {
    // One client for the whole test, like one browser tab, with the app's long staleTime.
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: 5 * 60_000, retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result, rerender } = renderHook(() => usePublicPlayerPool({ poolId: 'pool-1' }), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual({ pool_id: 'pool-1', me: { who: 'user-a' } }));

    userId = 'user-b';
    rerender();
    await waitFor(() => expect(result.current.data).toEqual({ pool_id: 'pool-1', me: { who: 'user-b' } }));

    userId = null;
    rerender();
    await waitFor(() => expect(result.current.data).toEqual({ pool_id: 'pool-1', me: { who: null } }));
    expect(fetchPublic).toHaveBeenCalledTimes(3);
  });
});
