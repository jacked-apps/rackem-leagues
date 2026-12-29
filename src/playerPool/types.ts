/**
 * @fileoverview Shapes for the Player Pool feature. The snake_case ones mirror
 * the jsonb the RPCs return (supabase/migrations/2026120201*_player_pool*.sql)
 * so they pass straight through without remapping.
 */

/** Weekday names, as in `leagues.day_of_week`. */
export type Weekday = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

/** League game types a player can say they want, as in `leagues.game_type`. */
export type GameType = 'eight_ball' | 'nine_ball' | 'ten_ball';

/** What a player is looking for when they join. */
export type LookingFor = 'need_team' | 'have_team' | 'sub_only';

/** How someone came into a pool. */
/** 'team' / 'staff': added because they play on one of its teams, or help run it (2026-12-28). */
export type PoolSource = 'prospect' | 'invited' | 'previous' | 'team' | 'staff';

/** An organization's own pool, for its staff. */
export interface OrganizationPlayerPool {
  poolId: string;
  /** Open = shows up in search. Closed = only the link works. */
  isOpen: boolean;
  /** The secret part of the share link (`/pool/join/:token`). */
  joinToken: string;
}

/** One search result. */
/** An organization on Find a League's starting list. */
export interface TopPool {
  poolId: string;
  ownerName: string;
  city: string;
  state: string;
  /** Leagues currently running (status active). */
  leagueCount: number;
}

export interface PoolSearchResult {
  poolId: string;
  ownerName: string;
  city: string;
  state: string;
  /** What matched, e.g. "Venue: Sam's Billiards". */
  matchedOn: string;
}

/** One running league on the public organization page. */
export interface PoolLeague {
  id: string;
  day_of_week: Weekday;
  game_type: string;
  division: string | null;
}

/** The public organization page. No contact info, ever. */
/** One of the player's current teams in an organization. */
export interface PoolCurrentTeam {
  team_name: string;
  is_captain: boolean;
}

export interface PublicPlayerPool {
  pool_id: string;
  /** Opened through the owner's link (joining will be "invited"). */
  via_link: boolean;
  owner_name: string;
  city: string;
  state: string;
  operators: string[];
  venues: { name: string; city: string }[];
  /** Running leagues (status active). */
  leagues: PoolLeague[];
  /**
   * Where the signed-in caller stands, or null if they have no row. What they
   * picked after joining isn't stored: it went into the message to the league
   * operators (Ed, 2026-12-09; specifics belong to the planned want ads).
   */
  me: {
    opted_out: boolean;
    in_pool: boolean;
    /** The "I joined" message has gone to the league operators. */
    hello_sent: boolean;
    /** The chat it went to, so "Message ..." opens the same conversation. */
    hello_conversation_id: string | null;
    /** Plays on one of its teams (any season) or is its staff (2026-12-28). */
    belongs?: boolean;
    is_staff?: boolean;
    /** The pool's join token, for the invite-your-friends QR and link; null for outsiders. */
    share_token?: string | null;
    /** Their teams there in seasons that haven't finished (leaving takes them off). */
    current_teams?: PoolCurrentTeam[];
  } | null;
}

/** One person in the staff list. */
/**
 * A team a Player Pool member can be put on (onboarding 2.6): upcoming or
 * active season, not a bye, with how full it is.
 */
export interface PlacementTeam {
  team_id: string;
  team_name: string;
  league_name: string;
  player_count: number;
  roster_size: number;
}

export interface PlayerPoolMember {
  member_id: string;
  first_name: string;
  last_name: string;
  nickname: string | null;
  phone: string;
  email: string;
  has_account: boolean;
  played_before: boolean;
  last_played: { season_name: string; end_date: string } | null;
  current_teams: { team_name: string; day_of_week: Weekday }[];
  /** Null for a previous player the owner hasn't touched. */
  source: PoolSource | null;
  owner_note: string | null;
  hidden: boolean;
  opted_out: boolean;
  requested_at: string | null;
}

/**
 * An organization the signed-in player belongs to, with its Player Pool join
 * link token, for Invite a Friend (staff, in the pool, or on a team there).
 */
export interface InvitePool {
  poolId: string;
  organizationId: string;
  organizationName: string;
  joinToken: string;
}

/** An organization's pool the signed-in player is in (My Teams groups by these). */
export interface MyPlayerPool {
  poolId: string;
  organizationId: string;
  organizationName: string;
}
