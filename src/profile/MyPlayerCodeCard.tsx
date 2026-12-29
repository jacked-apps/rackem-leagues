/**
 * @fileoverview "My player code" on the profile (Ed 2026-12-28/29): in person,
 * the fastest way onto a team. The QR shows straight away, titled with the
 * player; their captain or league operator scans it from Edit Team. It works
 * only while this page is open.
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
          Show this QR code to your captain or league operator. They scan it from Edit Team to put you on their team.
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
