/**
 * @fileoverview MyTeams Page
 *
 * Mobile-first accordion view of all teams the logged-in user is on.
 * Each card shows glance info + always-visible actions (Schedule, Stats, and
 * for captains Edit + Invite); the expand reveals details (venue, captain,
 * roster). Scoring now lives in the "My Match" shortcut, so the old per-match
 * Quick Score buttons were removed from here.
 *
 * Flow: My Teams (card list) → tap a card to expand roster/details
 *
 * Teams are grouped under the organization that runs their league (Ed,
 * 2026-12-13; groupTeamsByOrg). Each organization's name opens its page, and
 * organizations whose pool the player is in with no team yet get a heading too.
 */

import { useContext, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { UserContext } from '@/context/UserContext';
import { useMemberId } from '@/api/hooks';
import { usePlayerTeams, useCaptainTeamEditData } from '@/api/hooks';
import { useResolvedLeaguePrefs } from '@/api/hooks/useResolvedLeaguePrefs';
import { useCaptainReupPrompt } from '@/hooks/useCaptainReupPrompt';
import { queryKeys } from '@/api/queryKeys';
import { TeamEditorModal } from '@/operator/TeamEditorModal';
import type { Venue, LeagueVenue } from '@/types/venue';
import type { TeamWithQueryDetails } from '@/types/team';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
// import { Link } from 'react-router-dom';
import { formatGameType, formatDayOfWeek } from '@/types/league';
import type { GameType, DayOfWeek } from '@/types/league';
import { PlayerNameLink } from '@/components/PlayerNameLink';
import { PlayerRoster } from '@/player/PlayerRoster';
import { NoTeamsCard } from '@/player/NoTeamsCard';
import { VenueWithMaps } from '@/components/VenueWithMaps';
import { PageHeader } from '@/components/PageHeader';
import { MapPin, AlertCircle, ArrowRight, Pencil, Bell, UserPlus } from 'lucide-react';
import { useTeamJoinRequests } from '@/api/hooks/useTeamJoinRequests';
import { parseLocalDate } from '@/utils/formatters';
import { buildLeagueTitle, getTimeOfYear } from '@/utils/leagueUtils';
import { TenBallIcon } from '@/components/icons/TenBallIcon';
import { NineBallIcon } from '@/components/icons/NineBallIcon';
import { EightBallIcon } from '@/components/icons/EightBallIcon';
import { JoinRequestList } from '@/onboarding/components/JoinRequestList';
import { TeamJoinRequestsDialog } from '@/onboarding/components/TeamJoinRequestsDialog';
import { TeamSignupStatus } from '@/onboarding/components/TeamSignupStatus';
import { InviteMyTeamButton } from '@/onboarding/InviteMyTeamButton';
import { MyJoinRequestsCard } from '@/onboarding/components/MyJoinRequestsCard';
import { ScanCodeButton } from '@/components/scan/ScanCodeButton';
import { ShareAppFold } from '@/components/ShareAppFold';
import { defaultOpenTeamId } from '@/onboarding/landingTeam';
import { useMyPlayerPools } from '@/api/hooks/usePlayerPool';
import { groupTeamsByOrg, type TeamOrg } from '@/player/groupTeamsByOrg';
import { OrgGroupHeading } from '@/player/OrgGroupHeading';


/** Per-device flag for the one-time captain "fill your roster" tip. */
const INVITE_TIP_KEY = 'onboarding-invite-tip-dismissed';

interface TeamData {
  team_id: string;
  teams: {
    id: string;
    team_name: string;
    captain_id: string;
    roster_size: number;
    captain: {
      id: string;
      first_name: string;
      last_name: string;
      system_player_number: number;
      bca_member_number: string | null;
    };
    venue: {
      id: string;
      name: string;
    } | null;
    team_players: Array<{
      member_id: string;
      is_captain: boolean;
      members: {
        id: string;
        first_name: string;
        last_name: string;
        system_player_number: number;
        bca_member_number: string | null;
      };
    }>;
    season: {
      id: string;
      season_name: string;
      league: {
        id: string;
        game_type: string;
        day_of_week: string;
        division: string | null;
        league_start_date: string;
        organization: {
          id: string;
          organization_name: string;
          player_pools: { id: string; pool_type: string; is_open: boolean }[];
        } | null;
      };
    };
  };
}

/** A team's organization, for grouping. */
function teamOrg(t: TeamData): TeamOrg | null {
  const org = t.teams.season.league.organization;
  if (!org) return null;
  const pool = org.player_pools.find((p) => p.pool_type === 'organization');
  return {
    id: org.id,
    name: org.organization_name,
    poolId: pool?.id ?? null,
    poolOpen: pool?.is_open ?? false,
  };
}

/**
 * Team accordion item component
 * Renders a single team with next match info and quick actions
 */
function TeamAccordionItem({
  teamData,
  memberId,
  needsReup,
  onEditTeam,
  onShowJoinRequests,
}: {
  teamData: TeamData;
  memberId: string | null;
  /** True if this team is in the captain's re-up prompt list — i.e.,
   *  the season is in its last 3 weeks and no submitted answer exists.
   *  Drives the "Re-up needed" pill below the team name. */
  needsReup: boolean;
  onEditTeam: (teamId: string) => void;
  /** Opens this team's Join requests window (onboarding 2.2). */
  onShowJoinRequests: (team: { id: string; name: string }) => void;
}) {
  const team = teamData.teams;
  const isCaptain = team.captain_id === memberId;
  const navigate = useNavigate();
  const leagueId = team.season.league.id;

  // Resolved preferences — lazy-migrates legacy leagues on first access
  const { data: leaguePrefs } = useResolvedLeaguePrefs(leagueId);
  const handicapType = leaguePrefs?.handicap_type ?? 'points';

  // Join requests waiting on this team (onboarding 2.2): a marker on the
  // card that opens this team's Join requests window (Approve / Decline).
  const { data: joinRequests } = useTeamJoinRequests();
  const waitingRequests = (joinRequests ?? []).filter((r) => r.team_id === team.id).length;

  // Calculate team readiness
  const minRoster = team.roster_size === 5 ? 3 : 5;
  const hasVenue = team.venue !== null;
  const hasMinRoster = team.team_players.length >= minRoster;
  const isReady = hasVenue && hasMinRoster;

  // Filter out captain from roster
  // const nonCaptainPlayers = team.team_players.filter(p => !p.is_captain);

  // Get the appropriate ball icon based on game type
  const getBallIcon = () => {
    const gameType = team.season.league.game_type;
    const iconSize = 32;

    if (gameType === 'nine_ball') {
      return <NineBallIcon size={iconSize} />;
    } else if (gameType === 'ten_ball') {
      return <TenBallIcon size={iconSize} />;
    } else {
      // eight_ball or default
      return <EightBallIcon size={iconSize} />;
    }
  };

  return (
    <AccordionItem
      key={team.id}
      value={team.id}
      className="bg-card border rounded-lg shadow-sm"
    >
      <AccordionTrigger className="pl-4 pr-1 py-4 hover:no-underline [&[data-state=open]>svg]:rotate-180">
        <div className="flex flex-col gap-2 w-full">
          {/* Row 1: League name with ball icon - grid only for this row */}
          <div className="grid grid-cols-[36px_1fr_36px] gap-1 w-full items-center -mr-8">
            {/* Ball icon on left */}
            <div className="flex justify-center">
              {getBallIcon()}
            </div>

            {/* League name (centered) */}
            <div className="text-center">
              <h3 className="font-semibold text-lg text-foreground">
                {team.season.league.league_start_date ? (
                  buildLeagueTitle({
                    gameType: team.season.league.game_type,
                    dayOfWeek: team.season.league.day_of_week,
                    division: team.season.league.division,
                    season: getTimeOfYear(parseLocalDate(team.season.league.league_start_date)),
                    year: parseLocalDate(team.season.league.league_start_date).getFullYear(),
                  })
                ) : (
                  `${formatGameType(team.season.league.game_type as GameType)} ${formatDayOfWeek(team.season.league.day_of_week as DayOfWeek)}`
                )}
              </h3>
            </div>

            {/* Placeholder for chevron space (chevron is rendered outside grid by AccordionTrigger) */}
            <div></div>
          </div>

          {/* Row 2: Team name - full width left aligned */}
          <div className="flex items-center gap-2 w-full text-left">
            <h2 className="font-semibold text-xl text-foreground">
              {team.team_name}
            </h2>
          </div>

          {/* Row 2.5: Re-up reminder pill — only for captains whose
              team is in the last 3 weeks of the season and hasn't
              answered yet. Clicking takes the captain straight to the
              /reup page where they can submit. */}
          {isCaptain && needsReup && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                navigate('/reup');
              }}
              className="self-start flex items-center gap-2 rounded-md border border-warning/40 bg-warning/10 px-3 py-1.5 text-sm font-medium text-warning hover:bg-warning/20 transition-colors"
            >
              <Bell className="size-4" />
              Re-up needed for next season
              <ArrowRight className="size-4" />
            </button>
          )}

          {isCaptain && waitingRequests > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onShowJoinRequests({ id: team.id, name: team.team_name });
              }}
              className="self-start flex items-center gap-2 rounded-md border border-primary/40 bg-primary/10 px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary/20 transition-colors"
            >
              <UserPlus className="size-4" aria-hidden />
              {waitingRequests === 1 ? '1 join request' : `${waitingRequests} join requests`} waiting
              <ArrowRight className="size-4" aria-hidden />
            </button>
          )}

          {/* Captain glance: flag an incomplete setup. (The old match lines
              here were labels for the Quick Score buttons — both are gone now;
              My Match owns the path to scoring, View Schedule the rest.) */}
          {!isReady && (
            <div className="flex items-center justify-end w-full">
              <span className="text-xs font-bold px-2 py-0.5 rounded text-warning bg-warning/15">
                SETUP INCOMPLETE
              </span>
            </div>
          )}
        </div>
      </AccordionTrigger>

      {/* Always-visible actions (NOT behind the expand). Schedule + Stats for
          everyone; captains get a paired second row (Edit + Invite). */}
      <div className="px-4 pb-3 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="default"
            className="w-full"
            disabled={!isReady}
            onClick={() => {
              if (isReady) {
                window.location.href = `/team/${team.id}/schedule`;
              }
            }}
            loadingText="none"
          >
            View Schedule
          </Button>
          <Button
            variant="default"
            className="w-full"
            onClick={() => {
              window.location.href = `/league/${team.season.league.id}/season/${team.season.id}/standings`;
            }}
            loadingText="none"
          >
            Stats &amp; Standings
          </Button>
        </div>

        {/* Captain-only paired row: Edit + Invite. */}
        {isCaptain && (
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              className="w-full gap-1.5"
              onClick={() => onEditTeam(team.id)}
              loadingText="none"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Team
            </Button>
            <InviteMyTeamButton teamId={team.id} teamName={team.team_name} />
          </div>
        )}
      </div>

      <AccordionContent className="px-4 pb-4">
        <div className="space-y-4 pt-2">
          {/* Team Readiness Warning (Captains Only) — details for the
              "SETUP INCOMPLETE" glance pill above. */}
          {isCaptain && !isReady && (
            <div className="p-3 bg-warning/10 border border-warning/40 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-5 w-5 text-warning mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-warning">
                    Team Setup Incomplete
                  </p>
                  <ul className="text-sm text-foreground mt-1 space-y-1">
                    {!hasVenue && <li>• Home venue required</li>}
                    {!hasMinRoster && (
                      <li>
                        • Minimum {minRoster} players required (
                        {team.team_players.length}/{team.roster_size} currently)
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Home Venue — one line, clickable → Google Maps (blue). The
              "Home Venue -" label is dropped on mobile (icon + name only) to
              save space. Edit Team moved to the action buttons above. */}
          <div className="flex items-center gap-1.5 text-sm">
            <MapPin className="h-4 w-4 shrink-0 text-info" />
            <span className="hidden sm:inline text-muted-foreground">Home Venue -</span>
            {team.venue ? (
              <VenueWithMaps venueId={team.venue.id} showIcon={false} />
            ) : (
              <span className="text-muted-foreground">No venue assigned</span>
            )}
          </div>

          {/* Captain — one row. Desktop: "Captain -" label; mobile: the blue
              (C) marker used in the roster. Player number dropped. */}
          <div className="flex items-center gap-1.5 text-sm">
            <span className="hidden sm:inline text-muted-foreground">Captain -</span>
            <span className="sm:hidden font-bold text-info">(C)</span>
            <PlayerNameLink
              playerId={team.captain.id}
              playerName={`${team.captain.first_name} ${team.captain.last_name}`}
              className={team.captain.id === memberId ? 'font-semibold text-primary' : ''}
            />
          </div>

          {/* Roster */}
          <PlayerRoster
            playerIds={team.team_players.map(p => p.member_id)}
            handicapType={handicapType}
            handicapVariant="standard"
            gameType={team.season.league.game_type as 'eight_ball' | 'nine_ball' | 'ten_ball'}
            leagueId={team.season.league.id}
            captainId={team.team_players.find(p => p.is_captain)?.member_id}
            rosterSize={team.roster_size}
          />

          {/* Sign-ups (onboarding 3.1, captain only): signed up / invited /
              not invited yet / asked to join, in one place. */}
          {isCaptain && (
            <TeamSignupStatus
              teamId={team.id}
              teamName={team.team_name}
              playerIds={team.team_players.map((p) => p.member_id)}
              onShowJoinRequests={onShowJoinRequests}
            />
          )}
        </div>
      </AccordionContent>
    </AccordionItem>
  );
}

export function MyTeams() {
  const userContext = useContext(UserContext);
  const queryClient = useQueryClient();
  const memberId = useMemberId();

  // Fetch teams using TanStack Query
  const { data: teamsData = [], isLoading: loading, error: teamsError } = usePlayerTeams(memberId);
  const teams = (teamsData || []) as unknown as TeamData[];
  const error = teamsError ? 'Unable to load your teams' : null;

  // Organizations whose Player Pool this player is in.
  const { data: myPools = [] } = useMyPlayerPools(memberId);
  const groups = groupTeamsByOrg(teams, teamOrg, myPools);
  const poolOnlyGroups = groups.filter((g) => g.teams.length === 0);

  // Teams in the re-up window that this captain still owes an answer
  // for. We pass each team's id down to TeamAccordionItem so the pill
  // shows on the right row(s). Empty/idle for non-captains and for
  // seasons not in the 3-week window.
  const { data: reupPrompts = [] } = useCaptainReupPrompt();
  const reupTeamIds = new Set(reupPrompts.map((p) => p.teamId));

  // Team editing modal state
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [requestsTeam, setRequestsTeam] = useState<{ id: string; name: string } | null>(null);

  // One-time "fill your roster" tip — shown once at the top of the page for
  // captains (replaces the old per-card tip). Dismissal persists per device.
  const [inviteTipDismissed, setInviteTipDismissed] = useState(
    () => localStorage.getItem(INVITE_TIP_KEY) === '1',
  );

  // Fetch edit data when team is selected for editing
  const { data: editData, isLoading: loadingEditData } = useCaptainTeamEditData(editingTeamId);

  // Handle edit button click
  const handleEditTeam = (teamId: string) => {
    setEditingTeamId(teamId);
  };

  // Handle successful team update
  const handleTeamUpdateSuccess = async () => {
    setEditingTeamId(null);

    // Invalidate teams cache to refetch updated data
    if (memberId) {
      await queryClient.invalidateQueries({
        queryKey: queryKeys.teams.byMember(memberId),
      });
    }
  };

  // Handle cancel editing
  const handleCancelEdit = () => {
    setEditingTeamId(null);
  };

  if (userContext?.loading || loading) {
    return (
      <div className="container mx-auto p-6">
        <p className="text-center text-muted-foreground">Loading your teams...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <p className="text-center text-destructive">{error}</p>
      </div>
    );
  }

  if (!userContext?.isLoggedIn) {
    return (
      <div className="container mx-auto p-6">
        <p className="text-center text-muted-foreground">
          Please log in to view your teams
        </p>
      </div>
    );
  }

  // Captains get one top-of-page invite tip (replaces the old per-card tip).
  const isCaptainOfAnyTeam = teams.some((t) => t.teams.captain_id === memberId);

  return (
    <div className="min-h-screen bg-muted">
      {/* My Teams is a top-level page, so Back goes up to Home (Ed,
          2026-12-13: once on a team there was no way back to Home). Always
          Home rather than "the previous page": after sign-in the previous
          page is the login screen. */}
      <PageHeader
        title="My Teams"
        backTo="/"
        backLabel="Home"
      />

      {/* Main Content */}
      <main className="px-4 py-6 max-w-2xl mx-auto space-y-6">
        {/* Onboarding cascade: pending join requests for teams this captain
            approves. Renders nothing when there are none. */}
        <JoinRequestList title="Join requests" />

        {/* My own requests to join a team, while the captain decides (Ed
            2026-12-27). Renders nothing when there are none. */}
        <MyJoinRequestsCard />

        {/* One-time "fill your roster" nudge for captains — a single card here
            instead of one on every captain team card. */}
        {isCaptainOfAnyTeam && !inviteTipDismissed && (
          <div className="rounded-md border border-primary/30 bg-primary/5 p-3 text-sm">
            <p className="font-medium">Fill your roster the easy way</p>
            <p className="text-muted-foreground">
              Tap <span className="font-medium">Invite</span> on any team you captain to
              share one link with your players. As each signs up you'll get a request to
              approve — tap Add and they're on the team.
            </p>
            <Button
              variant="link"
              loadingText="none"
              className="h-auto px-0"
              onClick={() => {
                localStorage.setItem(INVITE_TIP_KEY, '1');
                setInviteTipDismissed(true);
              }}
            >
              Got it
            </Button>
          </div>
        )}

        {teams.length === 0 ? (
          // Organizations they belong to first (Ed: "show the tester org,
          // then the not-on-any-teams business"), then how to get on a team.
          <>
            {poolOnlyGroups.map((g) => (
              <OrgGroupHeading key={g.organizationId} organizationName={g.organizationName}
                poolId={g.poolId} poolOnly />
            ))}
            <NoTeamsCard />
          </>
        ) : (
          <>
          {/* Joining another team at the venue: scan the captain's code. */}
          <div className="flex justify-end">
            <ScanCodeButton variant="outline" size="sm" />
          </div>
          <Accordion
            type="single"
            collapsible
            className="space-y-4"
            // A player on exactly one team lands with it open, so their roster
            // + details are visible without a tap. With several teams we don't
            // guess which to open.
            defaultValue={defaultOpenTeamId(teams.map((t) => t.teams.id))}
          >
            {groups.map((g) => (
              <section key={g.organizationId} className="space-y-3" aria-label={g.organizationName}>
                <OrgGroupHeading organizationName={g.organizationName} poolId={g.poolId}
                  poolOnly={g.teams.length === 0} />
                {g.teams.map((teamData) => (
                  <TeamAccordionItem
                    key={teamData.teams.id}
                    teamData={teamData}
                    memberId={memberId}
                    needsReup={reupTeamIds.has(teamData.teams.id)}
                    onEditTeam={handleEditTeam}
                    onShowJoinRequests={setRequestsTeam}
                  />
                ))}
              </section>
            ))}
          </Accordion>
          </>
        )}
        {/* Ed 2026-12-29: the app's code, folded at the bottom for anyone. */}
        <div className="mt-6"><ShareAppFold /></div>
      </main>

      <TeamJoinRequestsDialog team={requestsTeam} onClose={() => setRequestsTeam(null)} />

      {/* Team Editor Modal for Captains */}
      {editingTeamId && editData && !loadingEditData && (
        <TeamEditorModal
          leagueId={editData.leagueId}
          seasonId={editData.seasonId}
          rosterSize={editData.rosterSize}
          lineupSize={editData.lineupSize}
          // Raw rows: a few columns (table counts / number arrays, team stat
          // counters) are schema-nullable but the editor's app types aren't.
          venues={editData.venues as Venue[]}
          leagueVenues={editData.leagueVenues as LeagueVenue[]}
          members={editData.members}
          defaultTeamName={editData.team.team_name}
          allTeams={editData.allTeams as TeamWithQueryDetails[]}
          existingTeam={{
            id: editData.team.id,
            team_name: editData.team.team_name,
            captain_id: editData.team.captain_id,
            home_venue_id: editData.team.home_venue_id,
            roster_size: editData.team.roster_size,
          }}
          onSuccess={handleTeamUpdateSuccess}
          onCancel={handleCancelEdit}
          variant="captain"
        />
      )}
    </div>
  );
}
