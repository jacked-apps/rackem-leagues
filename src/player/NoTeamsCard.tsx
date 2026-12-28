/**
 * @fileoverview NoTeamsCard — what My Teams shows a member who is on no team.
 *
 * Signing in lands on My Teams, which used to say only "You are not currently
 * on any teams" and stop there. A brand-new member had no next step. This card
 * says how a player gets onto a team (a captain adds them or sends a join link)
 * and sends them to Find a League (`/find`) to look for one themselves, with
 * the Home page as the second option (running your own league, and the rest).
 *
 * At the venue (Ed 2026-12-27) the fastest way on is the captain's team QR, so
 * Scan a QR code comes first: scan it, ask to join, the captain approves.
 */

import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, Search } from 'lucide-react';
import { ScanCodeButton } from '@/components/scan/ScanCodeButton';

/** Empty state for My Teams; takes no props. */
export function NoTeamsCard() {
  const navigate = useNavigate();

  return (
    <Card>
      <CardContent className="p-8 text-center space-y-4">
        <Users className="h-12 w-12 text-muted-foreground mx-auto" />
        <div className="space-y-1">
          <p className="font-medium">You're not on any teams yet</p>
          <p className="text-sm text-muted-foreground">
            With your captain? Tap Scan a QR code and point it at their team's QR code.
            Or open the join link they sent you, or look for a league near you.
          </p>
        </div>
        <div className="flex flex-col items-center gap-2">
          <ScanCodeButton size="lg" />
          <Button variant="outline" onClick={() => navigate('/find')}>
            <Search className="h-4 w-4" />
            Find a League
          </Button>
          <Button variant="outline" onClick={() => navigate('/')}>
            More options on the Home page
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
