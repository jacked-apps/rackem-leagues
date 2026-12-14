/**
 * @fileoverview TeamsPanel — the main "Teams" section of the Manage Teams editing
 * surface: Import-from-last-season, the empty states, the team list (BYE last),
 * and Add Team at the bottom, next to the BYE (Ed 2026-12-13). With a BYE, Add
 * Team opens FillByeDialog, which steers the operator to fill the BYE instead.
 * Presentational — the container owns the data + actions. Extracted from `src/operator/TeamManagement.tsx`
 * as part of the content/chrome decomposition.
 */

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TeamCard } from '@/operator/components/TeamCard';
import type { LeagueVenue } from '@/types/venue';
import type { TeamWithQueryDetails } from '@/types/team';
import { sortTeamsForList } from './sortTeamsForList';
import { FillByeDialog } from './FillByeDialog';

interface TeamsPanelProps {
  teams: TeamWithQueryDetails[];
  leagueVenues: LeagueVenue[];
  /** Set when a previous season exists → enables Import (only when team list empty). */
  previousSeasonId: string | null;
  /** Null until a season is in scope — gates Add Team + Import. */
  seasonId: string | null;
  importingTeams: boolean;
  isAtMaxTeams: boolean;
  /** An open BYE slot exists → steer the operator to fill it, not add a team. */
  hasBye: boolean;
  maxTeams: number;
  /** Ids of teams whose roster is expanded. */
  expandedTeams: Set<string>;
  onImport: () => void;
  onAddTeam: () => void;
  onEditTeam: (team: TeamWithQueryDetails) => void;
  onDeleteTeam: (teamId: string) => void;
  onToggleExpand: (teamId: string) => void;
}

export function TeamsPanel({
  teams,
  leagueVenues,
  previousSeasonId,
  seasonId,
  importingTeams,
  isAtMaxTeams,
  hasBye,
  maxTeams,
  expandedTeams,
  onImport,
  onAddTeam,
  onEditTeam,
  onDeleteTeam,
  onToggleExpand,
}: TeamsPanelProps) {
  const [fillByeOpen, setFillByeOpen] = useState(false);
  const byeTeam = teams.find((t) => t.status === 'bye');
  return (
    <div className="lg:col-span-8 bg-card rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-foreground">Teams</h2>
        <div className="flex gap-2">
          {previousSeasonId && teams.length === 0 && (
            <Button
              variant="outline"
              disabled={importingTeams || !seasonId}
              onClick={onImport}
              isLoading={importingTeams}
              loadingText="Importing..."
            >
              Import from Last Season
            </Button>
          )}
        </div>
      </div>

      {leagueVenues.length === 0 ? (
        <div className="text-center py-8 bg-info/10 border border-info/40 rounded-lg">
          <p className="text-foreground mb-2">Assign at least one venue before adding teams</p>
          <p className="text-sm text-info">Teams need a venue to call home</p>
        </div>
      ) : teams.length === 0 ? (
        <div className="text-center py-8">
          <div className="text-6xl mb-4">🎱</div>
          <h3 className="text-lg font-medium text-foreground mb-2">No Teams Yet</h3>
          <p className="text-muted-foreground mb-6">Add your first team to get started</p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* BYE last, the rest by name (sortTeamsForList). */}
          {sortTeamsForList(teams).map((team) => (
            <TeamCard
              key={team.id}
              team={team}
              isExpanded={expandedTeams.has(team.id)}
              onToggleExpand={() => onToggleExpand(team.id)}
              onEdit={() => onEditTeam(team)}
              onDelete={() => onDeleteTeam(team.id)}
            />
          ))}
        </div>
      )}

      {/* Add Team sits at the bottom, next to the BYE. With a BYE it opens the
          fill-the-BYE popup instead of a new team (Ed 2026-12-13). */}
      <div className="mt-4">
        <Button
          disabled={leagueVenues.length === 0 || !seasonId || (isAtMaxTeams && !hasBye)}
          onClick={hasBye && byeTeam ? () => setFillByeOpen(true) : onAddTeam}
          loadingText="none"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Team
        </Button>
        {isAtMaxTeams && !hasBye && (
          <p className="text-sm text-muted-foreground mt-1">Maximum of {maxTeams} teams reached.</p>
        )}
      </div>
      {byeTeam && (
        <FillByeDialog open={fillByeOpen} onOpenChange={setFillByeOpen} onFill={() => onEditTeam(byeTeam)} />
      )}
    </div>
  );
}
