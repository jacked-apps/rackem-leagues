/**
 * @fileoverview In-app captain invite help — the condensed, scannable version of
 * the captain onboarding guide, rendered inside the InfoButton popup next to the
 * "Team QR code" button.
 *
 * Kept deliberately plain and hand-holdy: a first-time captain (or a not-very-
 * techy one) should be able to follow it without a phone call. The fuller
 * walk-through lives in docs/guides/captain-onboarding-guide.md; this is the
 * at-a-glance version the captain sees right where they do the work.
 */

import React from 'react';

/**
 * The body shown inside the invite InfoButton popup. Presentational only — no
 * props, no state. Passed as `children` to <InfoButton>.
 */
export const InviteHelpContent: React.FC = () => (
  <div className="space-y-3">
    <p>
      Your team has <strong>one QR code</strong>. Players scan it to ask to join,
      and you tap <strong>Approve</strong> for each one. That's it.
    </p>

    <ol className="list-decimal space-y-2 pl-5">
      <li>
        <strong>Together?</strong> Tap <strong>Team QR code</strong> and let them scan
        it with the <strong>Scan a QR code</strong> button in the app (or their phone's
        camera).
      </li>
      <li>
        <strong>Not together?</strong> Tap <strong>Copy invite message</strong> under
        the code and paste it into a text or email. Same message for everybody.
      </li>
      <li>
        <strong>Then wait for their requests.</strong> You get a message for each
        one. Open it and approve or decline.
      </li>
    </ol>
  </div>
);
