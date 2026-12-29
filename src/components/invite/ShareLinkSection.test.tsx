/**
 * @fileoverview ShareLinkSection's two layouts: QR-first (a team's or an
 * organization's QR code, Ed 2026-12-28) shows the code open at the top with
 * what scanning it does; the plain layout keeps the QR folded away.
 */
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ShareLinkSection } from './ShareLinkSection';

const LINK = 'https://example.test/join/abc';

describe('ShareLinkSection', () => {
  it('QR-first: the code shows straight away, titled, with what scanning does', () => {
    const { container } = render(
      <ShareLinkSection
        registrationLink={LINK}
        shareMessage={`Join us: ${LINK}`}
        qrFirst
        qr={{ kind: 'team', name: 'Eight Ballers', caption: 'Players scan this to ask to join Eight Ballers.' }}
      />,
    );
    // Ed 2026-12-29: every code says what it stands for.
    expect(screen.getByText('Team: Eight Ballers')).toBeInTheDocument();
    expect(screen.getByText('Players scan this to ask to join Eight Ballers.')).toBeInTheDocument();
    // The QR code itself (qrcode.react draws it with crisp edges; icons don't).
    expect(container.querySelector('path[shape-rendering="crispEdges"]')).not.toBeNull();
    expect(screen.queryByText('Show QR Code')).not.toBeInTheDocument();
    // The message and link are still there, as the "send it" options.
    expect(screen.getByRole('button', { name: /copy invite message/i })).toBeInTheDocument();
  });

  it('plain layout: the QR stays folded behind Show QR Code', () => {
    const { container } = render(<ShareLinkSection registrationLink={LINK} qr={{ kind: 'player', name: 'Sam Lee' }} />);
    expect(screen.getByText('Show QR Code')).toBeInTheDocument();
    expect(container.querySelector('path[shape-rendering="crispEdges"]')).toBeNull();
    expect(screen.queryByText(/scan this/i)).not.toBeInTheDocument();
    // Opened, it's labeled too.
    fireEvent.click(screen.getByText('Show QR Code'));
    expect(screen.getByText('Player: Sam Lee')).toBeInTheDocument();
    expect(container.querySelector('path[shape-rendering="crispEdges"]')).not.toBeNull();
  });
});
