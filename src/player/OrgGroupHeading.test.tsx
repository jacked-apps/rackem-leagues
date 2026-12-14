/**
 * @fileoverview OrgGroupHeading: the organization's name opens its page and
 * tells that page it came from My Teams (so its Back returns there, Ed
 * 2026-12-13); without a pool page it is a plain name.
 */

import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { OrgGroupHeading } from './OrgGroupHeading';

/** Stands in for the pool page: shows the "came from" it was handed. */
function CameFrom() {
  const { state } = useLocation();
  return <p>back: {(state as { back?: string } | null)?.back ?? 'none'}</p>;
}

const renderHeading = (poolId: string | null) =>
  render(
    <MemoryRouter initialEntries={['/my-teams']}>
      <Routes>
        <Route path="/my-teams" element={<OrgGroupHeading organizationName="Tester Org" poolId={poolId} poolOnly={false} />} />
        <Route path="/pool/:poolId" element={<CameFrom />} />
      </Routes>
    </MemoryRouter>,
  );

describe('OrgGroupHeading', () => {
  it("opens the organization's page, telling it Back should return to My Teams", () => {
    renderHeading('p1');
    fireEvent.click(screen.getByRole('link', { name: 'Tester Org' }));
    expect(screen.getByText('back: /my-teams')).toBeTruthy();
  });

  it('is a plain name when there is no page to open', () => {
    renderHeading(null);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Tester Org' })).toBeTruthy();
  });
});
