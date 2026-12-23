/**
 * @fileoverview The invite email's wording (supabase/functions/_shared/
 * inviteEmail.ts). Onboarding 2.5 (Ed 2026-12-22): an invite sent from a team
 * says "(captain) invited you to (team)"; one sent from anywhere else says
 * "(inviter) invited you to play with (organization)" and tells them they'll
 * be in its Player Pool. Each has a "claim your history" version for someone
 * who already has an account. Names are escaped (they go into HTML we send).
 */

import { describe, it, expect } from 'vitest';
import { buildInviteEmail } from '../../../supabase/functions/_shared/inviteEmail';

const link = 'https://rackemleagues.com/claim-player?claim=m1&token=t1';

describe('buildInviteEmail', () => {
  it('organization invite, new player: names the organization and the Player Pool', () => {
    const { subject, html } = buildInviteEmail({
      isExistingUser: false, actionLink: link, inviterName: 'Lee Operator', organizationName: 'Valley League',
    });
    expect(subject).toBe("You're invited to play pool with Valley League");
    expect(html).toContain('<strong>Lee Operator</strong> invited you to play with <strong>Valley League</strong> on Rack\'em Leagues.');
    expect(html).toContain("You'll be in Valley League's Player Pool, so they can put you on a team");
    expect(html).toContain('Join Valley League');
    expect(html).toContain(`href="${link}"`);
    expect(html).not.toContain('their team');
  });

  it('organization invite, existing account: claim wording', () => {
    const { subject, html } = buildInviteEmail({
      isExistingUser: true, actionLink: link, inviterName: 'Lee Operator', organizationName: 'Valley League',
    });
    expect(subject).toBe('Claim your player history with Valley League');
    expect(html).toContain("claim your player history and join Valley League's Player Pool");
    expect(html).toContain('Claim Player History');
  });

  it('team invite keeps its wording, and a team wins over an organization', () => {
    const { subject, html } = buildInviteEmail({
      isExistingUser: false, actionLink: link, inviterName: 'Cap Tain', teamName: 'Pocket Pounderz', organizationName: 'Valley League',
    });
    expect(subject).toBe("You've been invited to Pocket Pounderz");
    expect(html).toContain('<strong>Cap Tain</strong> has invited you to <strong>Pocket Pounderz</strong>');
    expect(html).toContain('Join the Team');
    expect(html).not.toContain('Player Pool');
  });

  it('escapes names in the HTML', () => {
    const { html } = buildInviteEmail({
      isExistingUser: false, actionLink: link, inviterName: '<b>x</b>', organizationName: 'A & B <League>',
    });
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;');
    expect(html).toContain('A &amp; B &lt;League&gt;');
    expect(html).not.toContain('<League>');
  });
});
