/**
 * @fileoverview "My player code" on the profile (Ed 2026-12-28): in person,
 * the fastest way onto a team. The player shows it; their captain or league
 * operator scans it from Edit Team. It works only while it's on screen.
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

/** Show / hide my player code. */
export function MyPlayerCodeCard({ playerName }: MyPlayerCodeCardProps) {
  const { code, opening, problem, show, hide } = useMyPlayerCode();
  return (
    <Card>
      <CardHeader>
        <CardTitle>My player code</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Show this to your captain or league operator. They scan it from Edit Team to put you on their team.
        </p>
        {code ? (
          <>
            <LabeledQrCode kind="player" name={playerName} value={playerCodeLink(window.location.origin, code)}
              caption="This code stops working when you hide it or leave this page." />
            <Button variant="outline" loadingText="none" className="w-full" onClick={hide}>Hide my code</Button>
          </>
        ) : (
          <Button loadingText="Opening…" isLoading={opening} className="w-full" onClick={show}>Show my player code</Button>
        )}
        {problem && <p className="text-sm" role="alert">{problem}</p>}
      </CardContent>
    </Card>
  );
}
