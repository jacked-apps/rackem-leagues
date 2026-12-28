/**
 * @fileoverview /player-code/:code (Ed 2026-12-28). A player's code holds this
 * link so that a phone camera reading it opens something useful: a short note
 * saying the code is for a captain or league operator to scan from Edit Team.
 * Opening this page adds nobody to anything.
 */
import React from 'react';
import { JoinStatusCard } from './components/JoinStatusCard';

export const PlayerCodeInfoPage: React.FC = () => (
  <div className="min-h-screen bg-muted flex items-start justify-center p-4">
    <div className="w-full max-w-md mt-12">
      <JoinStatusCard
        title="This is a player's code"
        message="Captains and league operators: open Edit Team on your team and tap Scan a player's code to put this player on the roster."
      />
    </div>
  </div>
);
