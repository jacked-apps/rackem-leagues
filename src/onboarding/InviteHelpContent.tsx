/**
 * @fileoverview "How to build your team": the help inside the InfoButton next
 * to the captain's Invite request system (Ed 2026-12-28). Short and plain, so
 * a first-time captain can follow it without a phone call.
 *
 * The full picture (for us as well as captains) is in
 * docs/guides/invite-request-system.md; keep the two in step.
 */

import React from 'react';

/**
 * The body shown inside the InfoButton popup. Presentational only. Passed as
 * `children` to <InfoButton>.
 */
export const InviteHelpContent: React.FC = () => (
  <div className="space-y-3">
    <p>
      Your team has <strong>one link</strong>. Every way of inviting hands out
      that same link. A player who opens it asks to join, and you decide.
    </p>

    <ol className="list-decimal space-y-2 pl-5">
      <li>
        <strong>Get the link to your players.</strong> Open{' '}
        <strong>Invite request system</strong> and pick a way: scan the QR code
        (together), send the ready-made message (group text or email), or copy
        the link (any way you like).
      </li>
      <li>
        <strong>They ask to join.</strong> They sign in with their email, fill
        out a short profile and tap <strong>Ask to join this team</strong>.
      </li>
      <li>
        <strong>You add or decline.</strong> Each request shows on My Teams. If
        they already played as one of your placeholder names, pick that name so
        they keep their record.
      </li>
    </ol>

    <p>Added players show on your roster right away.</p>
  </div>
);
