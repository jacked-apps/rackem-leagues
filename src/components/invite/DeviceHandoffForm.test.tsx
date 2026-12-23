/**
 * @fileoverview Device Handoff form (onboarding 3.3): on the captain's phone
 * the player types email + password; success reports their email, and a
 * refusal (email taken, spot claimed) is shown in the words the data layer
 * gives, not a generic error.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderWithProviders, screen, userEvent } from '@/test/utils';

const create = vi.fn();
vi.mock('@/api/mutations/deviceHandoff', async (orig) => ({
  ...(await orig<typeof import('@/api/mutations/deviceHandoff')>()),
  createHandoffAccount: (i: unknown) => create(i),
}));

import { DeviceHandoffForm } from './DeviceHandoffForm';
import { HandoffError } from '@/api/mutations/deviceHandoff';

const onSuccess = vi.fn();

async function fillAndSubmit() {
  const user = userEvent.setup();
  renderWithProviders(
    <DeviceHandoffForm playerId="p1" playerName="Pat Lee" initialEmail=" pat@x.com " onSuccess={onSuccess} onBack={vi.fn()} />);
  await user.type(screen.getByLabelText('Password'), 'secret-1');
  await user.type(screen.getByLabelText('Confirm Password'), 'secret-1');
  await user.click(screen.getByRole('button', { name: /create account/i }));
}

beforeEach(() => vi.clearAllMocks());

describe('DeviceHandoffForm', () => {
  it('makes the account for that player and reports their email', async () => {
    create.mockResolvedValue({ userId: 'u1' });
    await fillAndSubmit();
    expect(create).toHaveBeenCalledWith({ playerId: 'p1', email: ' pat@x.com ', password: 'secret-1' });
    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalledWith('pat@x.com'));
  });

  it('a refusal shows its own words', async () => {
    create.mockRejectedValue(new HandoffError('That email already has an account. Send them an invite instead, and they can sign in with it.'));
    await fillAndSubmit();
    expect(await screen.findByText('That email already has an account. Send them an invite instead, and they can sign in with it.')).toBeTruthy();
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
