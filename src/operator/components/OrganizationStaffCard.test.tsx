/**
 * @fileoverview Add Staff on the new picker (Ed 2026-12-31): Player Pool /
 * All players chips, current staff left out, and "Add as Admin" adds the
 * member that was picked.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import type { PartialMember } from '@/types/member';

const add = vi.fn().mockResolvedValue(undefined);
vi.mock('@/api/hooks', () => ({
  useOrganizationStaff: () => ({ data: [{ id: 's1', member_id: 'ann', position: 'admin', member: { first_name: 'Ann', last_name: 'Op' } }], isLoading: false }),
  useAddOrganizationStaff: () => ({ mutateAsync: add, isPending: false }),
  useRemoveOrganizationStaff: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
const fieldProps = vi.fn();
const pat: PartialMember = { id: 'pat', first_name: 'Pat', last_name: 'Ko', system_player_number: 7, bca_member_number: null, user_id: 'u' };
vi.mock('@/components/playerPicker/PlayerPickerField', () => ({
  PlayerPickerField: (p: { selectedName: string | null; onPick: (m: PartialMember) => void }) => {
    fieldProps(p);
    return <button onClick={() => p.onPick(pat)}>{p.selectedName ?? 'pick'}</button>;
  },
}));

import { OrganizationStaffCard } from './OrganizationStaffCard';

describe('OrganizationStaffCard: Add Staff', () => {
  it('chips for pool and all, current staff left out; adds the picked member', async () => {
    render(<OrganizationStaffCard organizationId="org-1" currentMemberId="me" />);
    fireEvent.click(screen.getByRole('button', { name: /Add Staff/ }));
    expect(fieldProps.mock.calls.at(-1)![0]).toMatchObject({ organizationId: 'org-1', scopes: ['pool', 'all'], excludeIds: ['ann'] });
    fireEvent.click(screen.getByRole('button', { name: 'pick' }));
    expect(screen.getByRole('button', { name: 'Pat Ko' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add as Admin' }));
    await waitFor(() => expect(add).toHaveBeenCalledWith({ organizationId: 'org-1', memberId: 'pat', position: 'admin', addedBy: 'me' }));
  });
});
