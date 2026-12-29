/**
 * @fileoverview Query Key Factory
 *
 * Centralized query key definitions for TanStack Query.
 * Provides type-safe, consistent query keys across the application.
 *
 * Benefits:
 * - Single source of truth for cache keys
 * - Type-safe query key access
 * - Easy invalidation patterns (e.g., invalidate all team queries)
 * - Prevents typos and inconsistencies
 *
 * Pattern:
 * - Base keys for collections: ['members'], ['teams']
 * - Specific keys for details: ['members', id], ['teams', leagueId]
 * - Hierarchical invalidation: invalidate(['teams']) clears all team queries
 *
 * @example
 * // In a query
 * useQuery({ queryKey: queryKeys.members.detail(memberId), ... })
 *
 * // Invalidate all member queries
 * queryClient.invalidateQueries({ queryKey: queryKeys.members.all })
 *
 * // Invalidate specific member
 * queryClient.invalidateQueries({ queryKey: queryKeys.members.detail(memberId) })
 */

export const queryKeys = {
  /**
   * Member-related query keys
   */
  members: {
    /** Base key for all member queries */
    all: ['members'] as const,

    /** Member by ID */
    detail: (id: string) => [...queryKeys.members.all, id] as const,

    /** Member by auth user ID */
    byUser: (userId: string) => [...queryKeys.members.all, 'user', userId] as const,

    /** Current logged-in member */
    current: () => [...queryKeys.members.all, 'current'] as const,

    /** Check if member is captain of any team */
    isCaptain: (memberId: string) =>
      [...queryKeys.members.all, 'isCaptain', memberId] as const,
  },

  /**
   * Team-related query keys
   */
  teams: {
    /** Base key for all team queries */
    all: ['teams'] as const,

    /** The teams a player is on this season (name popover). Under teams.all so roster changes refresh it. */
    currentForPlayer: (memberId: string) => [...queryKeys.teams.all, 'currentForPlayer', memberId] as const,

    /** Team by ID with full details */
    detail: (id: string) => [...queryKeys.teams.all, id] as const,

    /** All teams in a league */
    byLeague: (leagueId: string) => [...queryKeys.teams.all, 'league', leagueId] as const,

    /** All teams in a season */
    bySeason: (seasonId: string) => [...queryKeys.teams.all, 'season', seasonId] as const,

    /** All teams a member is on */
    byMember: (memberId: string) => [...queryKeys.teams.all, 'member', memberId] as const,

    /** Team roster (players on team) — membership ids + captain flag only */
    roster: (teamId: string) => [...queryKeys.teams.detail(teamId), 'roster'] as const,

    /**
     * Team roster WITH member details (names, player numbers) for display.
     * A separate key from `roster` on purpose: same table, different shape.
     * Sharing one key would mean whichever query ran first decided what the
     * other consumer got back.
     */
    rosterWithMembers: (teamId: string) =>
      [...queryKeys.teams.detail(teamId), 'roster', 'members'] as const,
  },

  /**
   * Player Pool query keys (docs/plans/2026-12-01-001-feat-player-pool-plan.md).
   */
  playerPool: {
    /** Base key for all Player Pool queries */
    all: ['playerPool'] as const,
    /** An organization's own pool (id, open?, link token), staff only */
    forOrganization: (orgId: string) => [...queryKeys.playerPool.all, 'org', orgId] as const,
    /** The staff list of everyone in a pool */
    members: (poolId: string) => [...queryKeys.playerPool.all, 'members', poolId] as const,
    /** Busiest open organizations, shown before anything is typed */
    top: () => [...queryKeys.playerPool.all, 'top'] as const,
    /** Public search results */
    search: (query: string) => [...queryKeys.playerPool.all, 'search', query] as const,
    /**
     * The Player Picker's search. Lives under playerPool so any pool change
     * (join, leave, put on a team) refreshes it.
     */
    picker: (scope: string, orgId: string | null, query: string) =>
      [...queryKeys.playerPool.all, 'picker', scope, orgId, query] as const,
    /** The public organization page, by pool id or link token */
    /** Per viewer: the page includes the signed-in person's own status. */
    publicView: (key: string, viewer: string) => [...queryKeys.playerPool.all, 'public', key, viewer] as const,
    /** The organization pools a player is in (My Teams' headings) */
    mine: (memberId: string) => [...queryKeys.playerPool.all, 'mine', memberId] as const,
    /** Invite a Friend: the organizations a player belongs to, with join links */
    invites: (memberId: string) => [...queryKeys.playerPool.all, 'invites', memberId] as const,
    /** Teams a pool member can be put on, for the organization's pool screen */
    placementTeams: (orgId: string) => [...queryKeys.playerPool.all, 'placementTeams', orgId] as const,
  },

  /**
   * Onboarding cascade query keys (join-by-link → request → approve).
   */
  teamJoin: {
    /** Base key for all join-cascade queries */
    all: ['teamJoin'] as const,

    /** The public join view for a given token (Unit 2) */
    view: (token: string) => [...queryKeys.teamJoin.all, 'view', token] as const,

    /** An email invite's details (claim page front door, onboarding 2.1) */
    invite: (token: string) => [...queryKeys.teamJoin.all, 'invite', token] as const,

    /** The approver's pending-request feed across all approvable teams (Unit 5/6) */
    requests: () => [...queryKeys.teamJoin.all, 'requests'] as const,

    /** My chats with people whose join request waits on me (pinned in Messages, onboarding 2.2) */
    requestChats: (memberId: string, requesterIds: string[], conversationIds: string[]) =>
      [...queryKeys.teamJoin.all, 'requestChats', memberId, requesterIds, conversationIds] as const,

    /** A team's unclaimed placeholders for the Replace picker (Unit 5) */
    placeholders: (teamId: string) =>
      [...queryKeys.teamJoin.all, 'placeholders', teamId] as const,

    /** A team's full roster (registered + placeholders) for the expanded approve card */
    roster: (teamId: string) =>
      [...queryKeys.teamJoin.all, 'roster', teamId] as const,

    /** The caller's approved-but-unacknowledged joins — the "you're in" feed (Unit 3) */
    approved: () => [...queryKeys.teamJoin.all, 'approved'] as const,

    /** The caller's own waiting / turned-down requests, for the Waiting for approval card */
    mine: () => [...queryKeys.teamJoin.all, 'mine'] as const,

    /** A team's current join token, for the share link (Unit 7) */
    token: (teamId: string) => [...queryKeys.teamJoin.all, 'token', teamId] as const,

    /** A league's not-yet-onboarded captains + link, for the LO onboard list */
    leagueTeams: (leagueId: string) =>
      [...queryKeys.teamJoin.all, 'leagueTeams', leagueId] as const,
  },

  /**
   * League-related query keys
   */
  leagues: {
    /** Base key for all league queries */
    all: ['leagues'] as const,

    /** League by ID */
    detail: (id: string) => [...queryKeys.leagues.all, id] as const,

    /** Leagues by operator */
    byOperator: (operatorId: string) => [...queryKeys.leagues.all, 'operator', operatorId] as const,

    /** Active leagues */
    active: () => [...queryKeys.leagues.all, 'active'] as const,
  },

  /**
   * Season-related query keys
   */
  seasons: {
    /** Base key for all season queries */
    all: ['seasons'] as const,

    /** Season by ID */
    detail: (id: string) => [...queryKeys.seasons.all, id] as const,

    /** Seasons by league */
    byLeague: (leagueId: string) => [...queryKeys.seasons.all, 'league', leagueId] as const,

    /** Active seasons */
    active: () => [...queryKeys.seasons.all, 'active'] as const,
  },

  /**
   * Schedule-related query keys
   */
  schedules: {
    /** Base key for all schedule queries */
    all: ['schedules'] as const,

    /** Schedule for a season */
    bySeason: (seasonId: string) => [...queryKeys.schedules.all, 'season', seasonId] as const,

    /** Schedule for a team */
    byTeam: (teamId: string) => [...queryKeys.schedules.all, 'team', teamId] as const,

    /** Specific week in a season */
    week: (seasonId: string, weekNumber: number) =>
      [...queryKeys.schedules.bySeason(seasonId), 'week', weekNumber] as const,
  },

  /**
   * Match-related query keys
   */
  matches: {
    /** Base key for all match queries */
    all: ['matches'] as const,

    /** Match by ID */
    detail: (id: string) => [...queryKeys.matches.all, id] as const,

    /** Match lineup */
    lineup: (matchId: string) => [...queryKeys.matches.detail(matchId), 'lineup'] as const,

    /** Match games/scoring */
    games: (matchId: string) => [...queryKeys.matches.detail(matchId), 'games'] as const,

    /** Tiebreak record (match_tiebreakers + its lineups) */
    tiebreaker: (matchId: string) =>
      [...queryKeys.matches.detail(matchId), 'tiebreaker'] as const,

    /** Match game confirmations (many-eyes Layer-2 witness records) */
    confirmations: (matchId: string) =>
      [...queryKeys.matches.detail(matchId), 'confirmations'] as const,
  },

  /**
   * Race-related query keys (individual races — two players, a goal each)
   */
  races: {
    /** Base key for all race queries */
    all: ['races'] as const,

    /** Race by ID */
    detail: (id: string) => [...queryKeys.races.all, id] as const,

    /** The games played so far in a race */
    games: (raceId: string) => [...queryKeys.races.detail(raceId), 'games'] as const,

    /** The many-eyes witness records for a race's games */
    confirmations: (raceId: string) =>
      [...queryKeys.races.detail(raceId), 'confirmations'] as const,
  },

  /**
   * Messaging-related query keys
   */
  messages: {
    /** Base key for all message queries */
    all: ['messages'] as const,

    /** User's conversations list */
    conversations: (userId: string) => [...queryKeys.messages.all, 'conversations', userId] as const,

    /** Messages in a conversation */
    byConversation: (conversationId: string) =>
      [...queryKeys.messages.all, 'conversation', conversationId] as const,

    /** Unread message count */
    unreadCount: (userId: string) => [...queryKeys.messages.all, 'unread', userId] as const,

    /** Conversation participants */
    participants: (conversationId: string) =>
      [...queryKeys.messages.all, 'conversation', conversationId, 'participants'] as const,

    /** Conversation participants with member details (for TanStack Query) */
    conversationParticipants: (conversationId: string) =>
      [...queryKeys.messages.all, 'conversation', conversationId, 'participantsDetails'] as const,

    /** Conversation title */
    conversationTitle: (conversationId: string) =>
      [...queryKeys.messages.all, 'conversation', conversationId, 'title'] as const,

    /** Conversation type and auto-managed status */
    conversationType: (conversationId: string) =>
      [...queryKeys.messages.all, 'conversation', conversationId, 'type'] as const,

    /** Check if user is blocked */
    isUserBlocked: (userId: string, otherUserId: string) =>
      [...queryKeys.messages.all, 'blocked', userId, otherUserId] as const,

    /** Get other participant in DM */
    otherParticipant: (conversationId: string, currentUserId: string) =>
      [...queryKeys.messages.all, 'conversation', conversationId, 'other', currentUserId] as const,

    /** Blocked users list */
    blockedUsers: (userId: string) => [...queryKeys.messages.all, 'blockedUsers', userId] as const,

    /** Blocked users with details */
    blockedUsersDetails: (userId: string) =>
      [...queryKeys.messages.all, 'blockedUsers', userId, 'details'] as const,
  },

  /**
   * Venue-related query keys
   */
  venues: {
    /** Base key for all venue queries */
    all: ['venues'] as const,

    /** Venue by ID */
    detail: (id: string) => [...queryKeys.venues.all, id] as const,

    /** Venues by organization */
    byOrganization: (organizationId: string) => [...queryKeys.venues.all, 'organization', organizationId] as const,

    /** @deprecated Use byOrganization instead */
    byOperator: (operatorId: string) => [...queryKeys.venues.all, 'organization', operatorId] as const,
  },

  /**
   * Permission / authorization query keys.
   * A member's staff grants (organization_staff rows) are resolved live and
   * feed the `can(...)` check layer.
   */
  permissions: {
    /** Base key for all permission queries */
    all: ['permissions'] as const,

    /** A member's staff grants across all organizations */
    grants: (memberId: string) => [...queryKeys.permissions.all, 'grants', memberId] as const,
  },

  /**
   * Designation query keys. A designation describes the PERSON (developer today;
   * host / may-own-org later), resolved live from the member_designations store.
   */
  designations: {
    /** Base key for all designation queries */
    all: ['designations'] as const,

    /** A member's active designations */
    byMember: (memberId: string) => [...queryKeys.designations.all, 'member', memberId] as const,
  },

  /**
   * Operator-related query keys
   */
  operators: {
    /** Base key for all operator queries */
    all: ['operators'] as const,

    /** Operator by member ID */
    byMember: (memberId: string) => [...queryKeys.operators.all, 'member', memberId] as const,

    /** Operator ID lookup */
    id: (memberId: string) => [...queryKeys.operators.all, 'id', memberId] as const,
  },

  /**
   * Reporting-related query keys
   */
  reports: {
    /** Base key for all report queries */
    all: ['reports'] as const,

    /** Pending reports count for an organization */
    pending: (organizationId?: string) => [...queryKeys.reports.all, 'pending', organizationId] as const,

    /** Reports by operator */
    byOperator: (operatorId: string) => [...queryKeys.reports.all, 'operator', operatorId] as const,
  },

  /**
   * Tournament bracket tool query keys (Free Tier v1).
   * NOTE: distinct from `tournaments` below, which is the BCA/APA
   * championship-date lookup — a different concept.
   */
  brackets: {
    /** Base key for all bracket queries */
    all: ['brackets'] as const,

    /** A bracket's full organizer view (bracket + participants + matches) */
    detail: (id: string) => [...queryKeys.brackets.all, id] as const,

    /** The public share view for a share token */
    share: (shareToken: string) => [...queryKeys.brackets.all, 'share', shareToken] as const,

    /** A bracket's hopper — candidates + the official list (organizer only) */
    hopper: (id: string) => [...queryKeys.brackets.all, id, 'hopper'] as const,

    /** The organizer's past players available to add to this bracket */
    roster: (id: string) => [...queryKeys.brackets.all, id, 'roster'] as const,

    /** A player's view of a tournament, keyed by its join token */
    playerView: (joinToken: string) =>
      [...queryKeys.brackets.all, 'player', joinToken] as const,

    /** Tournaments the signed-in member is playing in */
    mine: () => [...queryKeys.brackets.all, 'mine'] as const,

    /** The current organizer's list of brackets */
    byCreator: (memberId: string) =>
      [...queryKeys.brackets.all, 'creator', memberId] as const,
  },

  /**
   * Game Room — a generic multi-device container games plug into.
   *
   * The shape IS the realtime contract: the room hook invalidates
   * `rooms.table(roomId, tableName)` whenever a listed game table changes, and
   * `rooms.detail(roomId)` is a PREFIX of every table key, so invalidating the
   * detail key on (re)subscribe refreshes the room and every game table at
   * once. Games MUST key their queries with `rooms.table`.
   */
  rooms: {
    /** Base key for all room queries */
    all: ['room'] as const,

    /** One room's state (row + seats + phones) — a prefix of every table key */
    detail: (roomId: string) => [...queryKeys.rooms.all, roomId] as const,

    /** The room's devices (a view of the same state, split so it can poll on its own cadence) */
    phones: (roomId: string) => [...queryKeys.rooms.all, roomId, 'room_phones'] as const,

    /** A game table's rows for this room — the key a game MUST use */
    table: (roomId: string, tableName: string) =>
      [...queryKeys.rooms.all, roomId, tableName] as const,

    /** The join page's read, keyed by the link/QR token */
    byToken: (joinToken: string) => [...queryKeys.rooms.all, 'token', joinToken] as const,

    /** Rooms the signed-in member currently has a device in */
    mine: (memberId: string) => [...queryKeys.rooms.all, 'mine', memberId] as const,
  },

  /**
   * Payment-method query keys — a player's saved card(s) on file (reusable for
   * tournaments, dues, etc.).
   */
  paymentMethods: {
    /** Base key for all payment-method queries */
    all: ['paymentMethods'] as const,

    /** A member's default card on file (or none) */
    default: (memberId: string) =>
      [...queryKeys.paymentMethods.all, 'default', memberId] as const,
  },

  /**
   * Tournament-related query keys
   */
  tournaments: {
    /** Base key for all tournament queries */
    all: ['tournaments'] as const,

    /** Tournament search */
    search: (query: string) => [...queryKeys.tournaments.all, 'search', query] as const,
  },

  /**
   * Player-related query keys (game stats, handicaps)
   */
  players: {
    /** Base key for all player queries */
    all: ['players'] as const,

    /** Player handicap calculation */
    handicap: (playerId: string) => [...queryKeys.players.all, 'handicap', playerId] as const,

    /** Player stats for a season */
    statsBySeason: (seasonId: string) => [...queryKeys.players.all, 'stats', 'season', seasonId] as const,
  },

  /**
   * Stats and Standings query keys
   */
  stats: {
    /** Base key for all stats queries */
    all: ['stats'] as const,

    /** Top shooters (player rankings) for a season */
    topShooters: (seasonId: string) => [...queryKeys.stats.all, 'top-shooters', seasonId] as const,

    /** Team standings for a season */
    standings: (seasonId: string) => [...queryKeys.stats.all, 'standings', seasonId] as const,

    /** Team stats (detailed breakdown) for a season */
    teamStats: (seasonId: string) => [...queryKeys.stats.all, 'team-stats', seasonId] as const,

    /** Feats of Excellence (special achievements) for a season */
    feats: (seasonId: string) => [...queryKeys.stats.all, 'feats', seasonId] as const,
  },
/**
   * Invite-related query keys
   */
  invites: {
    /** Base key for all invite queries */
    all: ['invites'] as const,

    /** Pending invites for the current user */
    pending: () => [...queryKeys.invites.all, 'pending'] as const,

    /** Invite status for a specific member */
    byMember: (memberId: string) => [...queryKeys.invites.all, 'member', memberId] as const,

    /** Invite statuses for multiple members (batch query) */
    byMembers: (memberIds: string[]) => [...queryKeys.invites.all, 'members', memberIds.sort().join(',')] as const,

    /** Invites for an organization (via team -> season -> league) */
    byOrganization: (organizationId: string) => [...queryKeys.invites.all, 'organization', organizationId] as const,
  },
} as const;

/**
 * Type helper for query keys
 * Utility type for extracting query key types
 */
export type QueryKeys = typeof queryKeys;
