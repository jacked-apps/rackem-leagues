/**
 * @fileoverview sendInviteEmail reports the email's real outcome: a 200 from
 * send-invite with email_sent:false must NOT read as "sent".
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

const invoke = vi.fn();
vi.mock('@/config/featureFlags', () => ({ ONE_TAP_INVITES_ENABLED: true }));
vi.mock('@/supabaseClient', () => ({ supabase: { functions: { invoke: (...a: unknown[]) => invoke(...a) } } }));

import { sendInviteEmail } from './sendInvite';

const params = {
  memberId: 'm1', email: 'ed@example.com', teamId: 't1', invitedByMemberId: 'c1',
  teamName: 'Sharks', captainName: 'Ed', baseUrl: 'https://staging.example',
};

describe('sendInviteEmail', () => {
  beforeEach(() => invoke.mockReset());

  it('says sent only when the function says the email went out', async () => {
    invoke.mockResolvedValue({ data: { success: true, email_sent: true }, error: null });
    expect(await sendInviteEmail(params)).toBe('sent');
    // oneTap passes the gate through, so the email gets a one-tap sign-in.
    expect(invoke).toHaveBeenCalledWith('send-invite', { body: { ...params, oneTap: true } });
  });

  it('a saved invite whose email failed is not reported as sent', async () => {
    invoke.mockResolvedValue({ data: { success: true, token_created: true, email_sent: false }, error: null });
    expect(await sendInviteEmail(params)).toBe('saved-not-sent');
  });

  it('an error from the function is a failure', async () => {
    invoke.mockResolvedValue({ data: null, error: { message: '401' } });
    expect(await sendInviteEmail(params)).toBe('failed');
  });
});
