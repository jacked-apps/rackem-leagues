/**
 * @fileoverview Shapes for the Player Pool feature. The snake_case ones mirror
 * the jsonb the RPCs return (supabase/migrations/2026120201*_player_pool*.sql)
 * so they pass straight through without remapping.
 */

/** Weekday names, as stored in `nights` and `leagues.day_of_week`. */
export type Weekday = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

/** League game types a player can be interested in, as stored in `games` and `leagues.game_type`. */
export type GameType = 'eight_ball' | 'nine_ball' | 'ten_ball';

/** What a player is looking for when they join. */
export type LookingFor = 'need_team' | 'have_team' | 'sub_only';

/** How someone came into a pool. */
export type PoolSource = 'prospect' | 'invited' | 'previous';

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
  /** The signed-in caller's own answers, or null if they have none. */
  me: {
    nights: Weekday[];
    games: GameType[];
    league_ids: string[];
    looking_for: LookingFor | null;
    player_note: string | null;
    opted_out: boolean;
    in_pool: boolean;
    /** The "I joined" message has gone to the league operators. */
    hello_sent: boolean;
  } | null;
}

/** One person in the staff list. */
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
  nights: Weekday[];
  looking_for: LookingFor | null;
  player_note: string | null;
  owner_note: string | null;
  hidden: boolean;
  opted_out: boolean;
  requested_at: string | null;
}
