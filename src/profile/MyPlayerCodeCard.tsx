/**
 * @fileoverview "My player code" on the profile (Ed 2026-12-28/29): in person,
 * the fastest way onto a team. The QR shows straight away, titled with the
 * player. What a scan does is up to the screen that scans it (today: Edit
 * Team adding a player), so the card names no place or person (Ed 2026-12-29).
 * It works only while this page is open.
 */
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LabeledQrCode } from '@/components/qr';
import { playerCodeLink } from '@/api/queries/playerCode';
import { useMyPlayerCode } from './useMyPlayerCode';

interface MyPlayerCodeCardProps {
  /** The player's name, for the code's title. */
  playerName: string;
}

/** The player's own QR code, open on arrival. */
export function MyPlayerCodeCard({ playerName }: MyPlayerCodeCardProps) {
  const { code, problem, retry } = useMyPlayerCode();
  return (
    <Card>
      <CardHeader>
        <CardTitle>My player code</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Show this code when someone is connecting you to something in the app. Make sure you know what
          the scan is for first. It only shares your name and player number, and only inside the app.
        </p>
        {code && (
          <LabeledQrCode kind="player" name={playerName} value={playerCodeLink(window.location.origin, code)}
            caption="This code works while this page is open." />
        )}
        {problem && (
          <>
            <p className="text-sm" role="alert">{problem}</p>
            <Button variant="outline" loadingText="none" onClick={() => void retry()}>Try again</Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
