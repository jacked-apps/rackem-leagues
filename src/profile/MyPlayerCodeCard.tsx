/**
 * @fileoverview "My player code" on the player's profile (Ed 2026-12-28).
 *
 * In person, the fastest way onto a team: the player taps Show my player
 * code, and their captain or league operator scans it from Edit Team. The
 * code belongs to this player only while it's on screen: Hide, or leaving the
 * page, erases it (a 30-minute backstop on the server covers a closed tab).
 * Each Show makes a new code, so an old screenshot doesn't work.
 */
import React, { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { closeMyPlayerCode, openMyPlayerCode, playerCodeLink } from '@/api/queries/playerCode';

export const MyPlayerCodeCard: React.FC = () => {
  const [code, setCode] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const [problem, setProblem] = useState('');
  // Whether a code is live, for the leave-the-page clean-up.
  const live = useRef(false);

  const show = async () => {
    setOpening(true);
    setProblem('');
    try {
      const fresh = await openMyPlayerCode();
      live.current = true;
      setCode(fresh);
    } catch {
      setProblem("Couldn't open your code. Check your connection and try again.");
    } finally {
      setOpening(false);
    }
  };

  const hide = () => {
    setCode(null);
    live.current = false;
    void closeMyPlayerCode().catch(() => undefined);
  };

  // Leaving the page erases the code.
  useEffect(() => () => {
    if (live.current) void closeMyPlayerCode().catch(() => undefined);
  }, []);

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
            <div className="flex justify-center p-2 bg-card rounded-lg border">
              <QRCodeSVG value={playerCodeLink(window.location.origin, code)} size={220} level="M" includeMargin={true} />
            </div>
            <p className="text-xs text-muted-foreground">This code stops working when you hide it or leave this page.</p>
            <Button variant="outline" loadingText="none" className="w-full" onClick={hide}>
              Hide my code
            </Button>
          </>
        ) : (
          <Button loadingText="Opening…" isLoading={opening} className="w-full" onClick={show}>
            Show my player code
          </Button>
        )}
        {problem && <p className="text-sm" role="alert">{problem}</p>}
      </CardContent>
    </Card>
  );
};
