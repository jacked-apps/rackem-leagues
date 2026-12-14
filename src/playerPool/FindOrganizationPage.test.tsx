/**
 * @fileoverview Tests for Find a League (`/find`): typing searches after a
 * pause, each result links to its organization page and says what matched,
 * too-short text shows the hint, no matches says so, and before anything is
 * typed the most active organizations are listed (leagues running, in words).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { FindOrganizationPage } from './FindOrganizationPage';

const searchHook = vi.fn();
// PageHeader reads the signed-in user (needs the app's providers); the header isn't under test.
vi.mock('@/components/PageHeader', () => ({ PageHeader: ({ title }: { title: string }) => <h1>{title}</h1> }));
vi.mock('@/api/hooks/usePlayerPool', () => ({
  usePlayerPoolSearch: (q: string) => searchHook(q),
  useTopPlayerPools: () => ({ data: [TOP] }),
}));

const SAMS = { poolId: 'pool-9', ownerName: 'Valley League', city: 'Mesa', state: 'AZ', matchedOn: "Venue: Sam's Billiards" };
const TOP = { poolId: 'pool-1', ownerName: 'Busy League', city: 'Tempe', state: 'AZ', leagueCount: 3 };

function renderPage() {
  return render(<MemoryRouter><FindOrganizationPage /></MemoryRouter>);
}

describe('FindOrganizationPage', () => {
  beforeEach(() => {
    searchHook.mockReset();
    searchHook.mockImplementation((q: string) => ({
      data: q === 'sams' || q === 'mesa' ? [SAMS] : [], isFetching: false, isError: false,
    }));
  });

  it('shows the hint until at least 2 letters are typed', () => {
    renderPage();
    expect(screen.getByText(/Type at least 2 letters/)).toBeTruthy();
  });

  it('searches what was typed and links each result to its organization page', async () => {
    renderPage();
    fireEvent.change(screen.getByLabelText('Search for a league organization'), { target: { value: ' sams ' } });
    await screen.findByText('Valley League');
    expect(searchHook).toHaveBeenLastCalledWith('sams');
    expect(screen.getByRole('link', { name: /Valley League/ }).getAttribute('href')).toBe('/pool/pool-9');
    expect(screen.getByText("Mesa, AZ · Matched Venue: Sam's Billiards")).toBeTruthy();
  });

  it('lists the most active organizations before anything is typed, and hides them once searching', async () => {
    renderPage();
    expect(screen.getByText('Most active organizations')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Busy League/ }).getAttribute('href')).toBe('/pool/pool-1');
    expect(screen.getByText('Tempe, AZ · 3 leagues running')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Search for a league organization'), { target: { value: 'sams' } });
    await screen.findByText('Valley League');
    expect(screen.queryByText('Busy League')).toBeNull();
  });

  it("keeps the search in the address, so Back from an organization brings it back", async () => {
    // Stands in for the organization page: shows where its Back arrow would go.
    const BackTarget = () => <p>back to {(useLocation().state as { back: string }).back}</p>;
    render(
      <MemoryRouter initialEntries={["/find?q=sams"]}>
        <Routes>
          <Route path="/find" element={<FindOrganizationPage />} />
          <Route path="/pool/:poolId" element={<BackTarget />} />
        </Routes>
      </MemoryRouter>,
    );
    expect((screen.getByLabelText("Search for a league organization") as HTMLInputElement).value).toBe("sams");
    fireEvent.click(await screen.findByRole('link', { name: /Valley League/ }));
    expect(screen.getByText("back to /find?q=sams")).toBeTruthy();
  });

  it('writes the search into the address, so the browser Back button and refresh keep it', async () => {
    const Address = () => <p>address {useLocation().search}</p>;
    render(<MemoryRouter initialEntries={['/find']}><FindOrganizationPage /><Address /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Search for a league organization'), { target: { value: ' sams ' } });
    await waitFor(() => expect(screen.getByText('address ?q=sams')).toBeTruthy());
  });

  it('marks where each result matched: the name and the matched value, never our own words', async () => {
    searchHook.mockImplementation((q: string) => ({
      data: q === 'mesa' ? [{ ...SAMS, matchedOn: 'City: Mesa' }] : q === 'ven' ? [SAMS] : [],
      isFetching: false, isError: false,
    }));
    const { container } = renderPage();
    const box = screen.getByLabelText('Search for a league organization');
    fireEvent.change(box, { target: { value: 'mesa' } });
    await screen.findByRole('link', { name: /Valley League/ });
    // "Mesa" appears twice ("Mesa, AZ" and the matched city); only the match is marked.
    expect([...container.querySelectorAll('mark')].map((m) => m.textContent)).toEqual(['Mesa']);
    // "ven" is in our label "Venue:", which is not where it matched: nothing marked.
    fireEvent.change(box, { target: { value: 'ven' } });
    await screen.findByText(/Matched Venue:/);
    expect(container.querySelectorAll('mark')).toHaveLength(0);
  });
  it('says nothing matched when the search comes back empty', async () => {
    renderPage();
    fireEvent.change(screen.getByLabelText('Search for a league organization'), { target: { value: 'zzz' } });
    await waitFor(() => expect(screen.getByText(/No organizations match "zzz"/)).toBeTruthy());
  });
});
