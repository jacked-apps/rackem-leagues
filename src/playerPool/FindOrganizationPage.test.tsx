/**
 * @fileoverview Tests for Find a League (`/find`): typing searches after a
 * pause, each result links to its organization page and says what matched,
 * too-short text shows the hint, and no matches says so.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { FindOrganizationPage } from './FindOrganizationPage';

const searchHook = vi.fn();
// PageHeader reads the signed-in user (needs the app's providers); the header isn't under test.
vi.mock('@/components/PageHeader', () => ({ PageHeader: ({ title }: { title: string }) => <h1>{title}</h1> }));
vi.mock('@/api/hooks/usePlayerPool', () => ({
  usePlayerPoolSearch: (q: string) => searchHook(q),
}));

const SAMS = { poolId: 'pool-9', ownerName: 'Valley League', city: 'Mesa', state: 'AZ', matchedOn: "Venue: Sam's Billiards" };

function renderPage() {
  return render(<MemoryRouter><FindOrganizationPage /></MemoryRouter>);
}

describe('FindOrganizationPage', () => {
  beforeEach(() => {
    searchHook.mockReset();
    searchHook.mockImplementation((q: string) => ({
      data: q === 'sams' ? [SAMS] : [], isFetching: false, isError: false,
    }));
  });

  it('shows the hint until at least 2 letters are typed', () => {
    renderPage();
    expect(screen.getByText(/Type at least 2 letters/)).toBeTruthy();
  });

  it('searches what was typed and links each result to its organization page', async () => {
    renderPage();
    fireEvent.change(screen.getByLabelText('Search for a league organization'), { target: { value: ' sams ' } });
    const name = await screen.findByText('Valley League');
    expect(searchHook).toHaveBeenLastCalledWith('sams');
    expect(name.closest('a')?.getAttribute('href')).toBe('/pool/pool-9');
    expect(screen.getByText("Mesa, AZ · Matched Venue: Sam's Billiards")).toBeTruthy();
  });

  it('says nothing matched when the search comes back empty', async () => {
    renderPage();
    fireEvent.change(screen.getByLabelText('Search for a league organization'), { target: { value: 'zzz' } });
    await waitFor(() => expect(screen.getByText(/No organizations match "zzz"/)).toBeTruthy());
  });
});
