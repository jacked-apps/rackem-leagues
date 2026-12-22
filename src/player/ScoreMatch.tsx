/**
 * @fileoverview Score Match Page — live match scoring (all formats).
 *
 * Mobile-first scoring page for any league preset. Renders through the
 * unified scoreboard, which composes display from
 * `lineup_size × win_condition × points_calculator` rather than the
 * pre-Unit-7 3v3-vs-5v5-vs-Fargo dispatch.
 *
 * Flow: Lineup Entry → Score Match → (Tiebreaker if needed)
 *
 * Features:
 * - UnifiedScoreboard with calculator-driven display hints
 * - Real-time updates via useMatchRealtime
 * - Confirmation flow (both teams must agree)
 * - Break & Run (B&R), Golden Break (8BB), runout, foul tracking
 * - Match end detection with winner announcement
 */
//import { watchMatchAndGames } from '@/realtime/useMatchAndGamesRealtime';

import { useEffect, useMemo, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { supabase } from '@/supabaseClient';
import { useResolvedLeaguePrefs } from '@/api/hooks/useResolvedLeaguePrefs';
import { useTiebreakLineupRedirect } from '@/hooks/useTiebreakLineupRedirect';
import { useMatchTiebreaker } from '@/api/hooks/useMatchTiebreaker';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { useCurrentMember } from '@/api/hooks';
import { InfoButton } from '@/components/InfoButton';
import { LineupChangeModal } from '@/components/scoring/LineupChangeModal';
import { LineupChangeRequestModal } from '@/components/scoring/LineupChangeRequestModal';
import { LineupSwapWaitingBanner } from '@/components/scoring/LineupSwapWaitingBanner';
import { getPlayerFullNameById } from '@/types/member';
import {
  requestLineupChange,
  approveLineupChange,
  denyLineupChange,
} from '@/api/mutations/matchLineups';
import { usePlayerHandicaps } from '@/api/hooks/usePlayerHandicaps';
// getAllGames no longer needed - all game data comes from database
import { getCompletedGamesCount } from '@/types/match';
import type { MatchWithLeagueSettings } from '@/types/match';
import { useMatchScoring } from '@/hooks/useMatchScoring';
import { useMatchScoringMutations } from '@/hooks/useMatchScoringMutations';
import { getPlayerStatsByPosition } from '@/hooks/usePlayerStatsByPosition';
import { ScoringDialog } from '@/components/scoring/ScoringDialog';
import { ConfirmationDialog } from '@/components/scoring/ConfirmationDialog';
import { EditGameDialog } from '@/components/scoring/EditGameDialog';
import { UnifiedScoreboard } from '@/components/scoring/UnifiedScoreboard';
import { TiebreakerScoreboard } from '@/components/scoring/TiebreakerScoreboard';
import { GamesList } from '@/components/scoring/GamesList';
import { DissentFlag } from '@/components/scoring/DissentFlag';
import { DisputeBanner } from '@/components/scoring/DisputeBanner';
import { DisputeDetailModal } from '@/components/scoring/DisputeDetailModal';
import { PeekConfirmDialog } from '@/components/scoring/PeekConfirmDialog';
import {
  deriveDissents,
  type GameForDissent,
} from '@/utils/match/deriveDissents';
import {
  deriveDisputes,
  type GameForDispute,
} from '@/utils/match/deriveDisputes';
import { TableNumberBar } from '@/components/scoring/TableNumberBar';
import { ConnectionIndicator } from '@/player/match/ConnectionIndicator';
import {
  decidePendingAction,
  buildConfirmationItem,
  buildVacateConfirmationItem,
  buildPersonalConfirmContext,
} from '@/utils/match/pendingConfirmations';
import { queryKeys } from '@/api/queryKeys';
import { useScoringParticipationModes } from '@/hooks/useScoringParticipationModes';
import { useGameDisplayMode } from '@/hooks/useGameDisplayMode';
import { ScoringSettingsMenu } from '@/components/scoring/ScoringSettingsMenu';
import { getTeamStats, getPlayerStats as getPlayerStatsUtil } from '@/types';
import { getCalculator } from '@/systems/calculators';
import { logger } from '@/utils/logger';
import { toast } from '@/lib/toast';
import { MatchPhaseGuard } from '@/player/match/MatchPhaseGuard';

function ScoreMatchBody() {
  const { matchId } = useParams<{ matchId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: member } = useCurrentMember();
  const memberId = member?.id;

  // Scoring participation modes (Auto-Confirm + I'm-Not-Scoring) with
  // consequence-scaled persistence — see useScoringParticipationModes. Auto-
  // Confirm survives a refresh but resets on leaving the page; I'm-Not-Scoring
  // lasts the whole match. The two are mutually exclusive.
  const { autoConfirm, setAutoConfirm, notScoring, setNotScoring } =
    useScoringParticipationModes(matchId);

  // Games-list column ordering (Break/Rack vs Home/Away), lifted here so both
  // the list's header bar and the settings gear stay in sync. Global + forever
  // (a pure display preference — see useGameDisplayMode).
  const { displayMode, toggleDisplayMode } = useGameDisplayMode();

  // Verification state
  const [isVerifying, setIsVerifying] = useState(false);

  // Many-eyes Amendment G: which disputed game (if any) is open in the
  // detail modal. `null` = modal closed.
  const [disputeDetailGameId, setDisputeDetailGameId] = useState<string | null>(null);

  // Many-eyes Unit 6: which fully-confirmed game (if any) is open in the
  // peek/confirm dialog. `null` = dialog closed. Triggered by tapping a
  // confirmed-state player name in GamesList.
  const [peekGameNumber, setPeekGameNumber] = useState<number | null>(null);

  // Ref to store mutations for use in real-time subscription
  // Holds the latest `mutations` object returned by useMatchScoringMutations
  // so the realtime subscription's confirmOpponentScore callback can call
  // it without having `mutations` itself in the callback's closure (which
  // would force the realtime channel to re-subscribe on every render).
  // Type is the return shape of useMatchScoringMutations — using
  // ReturnType keeps the ref aligned automatically if the hook's return
  // changes shape.
  const mutationsRef = useRef<ReturnType<typeof useMatchScoringMutations> | null>(null);

  // Games this device has already acted on (confirmed/denied/auto-confirmed)
  // but whose server state hasn't propagated back yet. confirmOpponentScore
  // waits ~500ms before invalidating, so without this guard the state-derived
  // scan below would re-pop a modal the scorer just resolved. Cleared per game
  // once the data shows it no longer needs my confirmation (server caught up).
  const handledConfirmations = useRef<Set<number>>(new Set());

  // Games this device has DISMISSED — tapped Cancel / the X / Escape on the
  // confirm prompt without confirming or denying ("not sure / didn't witness").
  // The scan below skips these so the prompt doesn't keep re-popping. Session-
  // scoped on purpose (lowest-consequence setting — a dismiss is just "not now",
  // not a vouch or a wipe): cleared per game once the data shows it no longer
  // needs my action (so a later re-score re-arms a fresh prompt).
  const dismissedConfirmations = useRef<Set<number>>(new Set());

  // Scoring modal state — declared up here (rather than next to the other
  // local UI state below) so Amendment H can pass it through useMatchScoring
  // into useMatchRealtime's gameUpdateOptions. The realtime handler reads it
  // to suppress the confirm-opponent prompt while the user's own initiator
  // modal is open for the same game.
  const [scoringGame, setScoringGame] = useState<{
    gameNumber: number;
    winnerTeamId: string;
    winnerPlayerId: string;
    winnerPlayerName: string;
    winnerWasScheduledBreaker: boolean;
  } | null>(null);

  // Use central scoring hook (replaces all manual data fetching)
  const {
    match,
    homeLineup,
    awayLineup,
    gameResults,
    gameConfirmations,
    homeThresholds,
    awayThresholds,
    homeTeamRoster,
    awayTeamRoster,
    userTeamId,
    isHomeTeam,
    goldenBreakCountsAsWin,
    gameType,
    getPlayerDisplayName: getPlayerDisplayNameFromHook,
    confirmationQueue,
    addToConfirmationQueue: addToConfirmationQueueFromHook,
    removeFromConfirmationQueue,
    myVacateRequests,
    players,
    connectionHealth,
    loading,
    error,
  } = useMatchScoring({
    matchId,
    memberId,
    matchType: '3v3',
    autoConfirm,
    // "I'm not scoring": forwarded so the realtime fast-path suppresses
    // confirm/vacate modals too (the scan guard alone misses realtime-driven
    // prompts).
    notScoring,
    // Amendment H: forward the open-initiator state so the realtime handler
    // can suppress confirm-opponent queue entries for that game while the
    // user is mid-fill (the user's submit will trigger Amendment D's
    // race-handling — a stacked confirm modal would be redundant + UX-broken).
    // Narrow to just the gameNumber the realtime handler reads.
    scoringGame: scoringGame ? { gameNumber: scoringGame.gameNumber } : null,
  });

  // Get user's team roster from the hook (already fetched for both teams)
  const teamRoster = isHomeTeam ? homeTeamRoster : awayTeamRoster;

  // Get the user's lineup (home or away based on isHomeTeam)
  const userLineup = isHomeTeam ? homeLineup : awayLineup;
  const opponentLineup = isHomeTeam ? awayLineup : homeLineup;

  // Resolved preferences — lazy-migrates legacy leagues on first access
  const { data: leaguePrefs } = useResolvedLeaguePrefs(match?.league?.id);

  // Tiebreak record — its lineups' lock flags gate tiebreaker mode below.
  const tiebreakQuery = useMatchTiebreaker(matchId);
  const tiebreakRecord = tiebreakQuery.data;
  const handicapType = leaguePrefs?.handicap_type ?? 'points';

  // Resolve the active points calculator name with live-prefs fallback.
  // Mirrors src/components/scoring/UnifiedScoreboard.tsx:614-617. The snapshot
  // is captured lazily at the first scoring event (PR #98), so on game 1 it's
  // null — falling back to the live league preference avoids hiding calculator-
  // aware modal sections. Uses `!== undefined` (not `??`) so
  // a deliberately-null snapshot value (a league opting out of points tracking)
  // is preserved.
  const snapshotPointsCalculator = (
    match?.system_snapshot as { points_calculator?: string | null } | null
  )?.points_calculator;
  const resolvedPointsCalculator =
    snapshotPointsCalculator !== undefined
      ? snapshotPointsCalculator
      : (leaguePrefs?.points_calculator ?? null);

  // Resolve the active calculator's params with the same snapshot-vs-live
  // fallback. The calculator's scoringPopupFields(params) reads these to
  // produce the per-side input spec. Empty params (`{}`) cause the
  // calculator to use its defaults — the modal does not interpret params.
  const snapshotPointsCalculatorParams = (
    match?.system_snapshot as { points_calculator_params?: Record<string, unknown> | null } | null
  )?.points_calculator_params;
  const resolvedPointsCalculatorParams =
    snapshotPointsCalculatorParams !== undefined
      ? snapshotPointsCalculatorParams
      : (leaguePrefs?.points_calculator_params as Record<string, unknown> | null | undefined) ?? null;

  // Get handicaps for roster players (for lineup change requests)
  const rosterPlayerIds = teamRoster.map((tp) => tp.member_id).filter(Boolean);
  const { handicaps: rosterHandicaps } = usePlayerHandicaps({
    playerIds: rosterPlayerIds,
    handicapType,
    handicapVariant: match?.league?.handicap_variant || 'standard',
    gameType: gameType,
    leagueId: match?.league?.id,
    matchId: matchId, // Per-match cache scoping - same handicaps as lineup page
  });

  // Lineup change mutations
  const requestLineupChangeMutation = useMutation({
    mutationFn: requestLineupChange,
    onSuccess: () => {
      toast.success('Lineup change request sent to opponent');
      setLineupChangeData(null);
      // Invalidate lineup queries to refresh data
      queryClient.invalidateQueries({ queryKey: queryKeys.matches.lineup(matchId!) });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to request lineup change');
    },
  });

  const approveLineupChangeMutation = useMutation({
    mutationFn: approveLineupChange,
    onSuccess: () => {
      toast.success('Lineup change approved');
      // Invalidate lineup queries to refresh data
      queryClient.invalidateQueries({ queryKey: queryKeys.matches.lineup(matchId!) });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to approve lineup change');
    },
  });

  const denyLineupChangeMutation = useMutation({
    mutationFn: denyLineupChange,
    onSuccess: () => {
      toast.info('Lineup change denied');
      // Invalidate lineup queries to refresh data
      queryClient.invalidateQueries({ queryKey: queryKeys.matches.lineup(matchId!) });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to deny lineup change');
    },
  });

  // (scoringGame state lives above useMatchScoring so Amendment H can thread
  // it into the realtime handler — see declaration near the top of the body.)
  const [breakAndRun, setBreakAndRun] = useState(false);
  const [goldenBreak, setGoldenBreak] = useState(false);
  // Unit 11b: configurable scoring fields. All default false/null; Fargo
  // matches require `loserValue` before submit (0 is a valid pick).
  const [breakFouled, setBreakFouled] = useState(false);
  const [winByForfeit, setWinByForfeit] = useState(false);
  const [runout, setRunout] = useState(false);
  const [earlyEight, setEarlyEight] = useState(false);
  const [loserValue, setLoserValue] = useState<number | null>(null);
  const [winnerValue, setWinnerValue] = useState<number | null>(null);

  // Opponent confirmation modal state
  const [confirmationGame, setConfirmationGame] = useState<{
    gameNumber: number;
    winnerPlayerName: string;
    breakAndRun: boolean;
    goldenBreak: boolean;
    breakFouled: boolean;
    runout: boolean;
    winByForfeit: boolean;
    earlyEight: boolean;
    winnerValue: number | null;
    loserValue: number | null;
    isVacateRequest?: boolean; // True if this is a request to vacate (undo) the game
  } | null>(null);

  // Edit game modal state
  const [editingGame, setEditingGame] = useState<{
    gameNumber: number;
    currentWinnerName: string;
  } | null>(null);

  // Lineup change modal state
  const [lineupChangeData, setLineupChangeData] = useState<{
    playerId: string;
    playerName: string;
    position: number;
  } | null>(null);

  // Process confirmation queue when modal closes or queue changes
  useEffect(() => {
    // Only process queue when modal is closed
    if (!confirmationGame && confirmationQueue.length > 0) {
      // console.log(
      //   'Modal closed, processing queue. Queue length:',
      //   confirmationQueue.length
      // );
      const nextConfirmation = confirmationQueue[0];
      //console.log('Showing game', nextConfirmation.gameNumber, 'from queue');

      // Add delay to allow Dialog component to clean up properly
      // This prevents the grey screen overlay issue
      setTimeout(() => {
        setConfirmationGame(nextConfirmation);
        removeFromConfirmationQueue(); // Remove first item from queue
      }, 1000);
    }
  }, [confirmationGame, confirmationQueue, removeFromConfirmationQueue]); // Watch both - but queue updates won't replace modal


  // Detect when all games are complete (works for any format: 3, 18, 25, etc.)
  // Total games = count of games in database
  //
  // The `totalGames > 0` guard is load-bearing: without it, an empty
  // gameResults map (initial render before games load) makes
  // `0 === 0 === true`, and the prevRef below initializes to true.
  // When games subsequently arrive, the effect sees a complete→incomplete
  // transition and spuriously CLEARS home_team_verified_by /
  // away_team_verified_by on the matches row. This was a pre-existing
  // bug that the deletion of the wait-for-prep loop made more reachable
  // — ScoreMatchBody now renders before games load instead of spinning.
  const totalGames = gameResults.size;
  const completedGames = getCompletedGamesCount(gameResults);
  const allGamesComplete = totalGames > 0 && completedGames === totalGames;

  // Debug: Log team identification and verification status
  // useEffect(() => {
  //   console.log('Match data updated with verification columns:', {
  //     matchId: match?.id,
  //     homeVerifiedBy: (match as any)?.home_team_verified_by,
  //     awayVerifiedBy: (match as any)?.away_team_verified_by,
  //   });
  // }, [match]);

  // Track previous allGamesComplete state to detect changes
  const prevAllGamesCompleteRef = useRef(allGamesComplete);

  // Save thresholds and handle verification when match completes/uncompletes
  // Note: gameResults is intentionally excluded - we only want this to trigger on completion state changes,
  // not on every game update. The gameResults check is a secondary validation for tiebreaker detection.
  useEffect(() => {
    const wasComplete = prevAllGamesCompleteRef.current;
    const isComplete = allGamesComplete;

    // If changed from incomplete to complete, save thresholds to database
    if (!wasComplete && isComplete && matchId && homeThresholds && awayThresholds) {
      supabase
        .from('matches')
        .update({
          home_to_win: homeThresholds.games_to_win,
          home_to_tie: homeThresholds.games_to_tie,
          away_to_win: awayThresholds.games_to_win,
          away_to_tie: awayThresholds.games_to_tie,
        })
        .eq('id', matchId)
        .then(({ error }) => {
          if (error) {
            logger.error('Error saving thresholds', { error: error.message });
          }
        });
    }

    // If changed from complete to incomplete, clear verification
    // BUT: Don't clear if tiebreaker games exist (this is the tiebreaker flow, not a vacate)
    if (wasComplete && !isComplete && matchId) {
      // Check if there are tiebreaker games
      const tiebreakerGames = Array.from(gameResults.values()).filter(g => g.is_tiebreaker);
      const hasTiebreakerGames = tiebreakerGames.length > 0;

      if (!hasTiebreakerGames) {
        supabase
          .from('matches')
          .update({
            home_team_verified_by: null,
            away_team_verified_by: null,
          })
          .eq('id', matchId)
          .then(({ error }) => {
            if (error) {
              logger.error('Error clearing verification status', { error: error.message });
            }
          });
      }
    }

    // Update ref for next comparison
    prevAllGamesCompleteRef.current = isComplete;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allGamesComplete, matchId, homeThresholds, awayThresholds]);

  /**
   * Handle verify button click
   * Updates the appropriate verification column based on user's team
   * Uses optimistic update and refetch to update UI immediately
   */
  const handleVerify = async () => {
    if (!matchId || !memberId || isHomeTeam === null) {
      return;
    }

    setIsVerifying(true);

    try {
      // Detect if this is a tiebreaker by checking for tiebreaker games
      const tiebreakerGames = Array.from(gameResults.values()).filter(g => g.is_tiebreaker);
      const isTiebreakerMode = tiebreakerGames.length > 0;

      // Use appropriate verification column based on mode
      const updateField = isTiebreakerMode
        ? (isHomeTeam ? 'home_tiebreaker_verified_by' : 'away_tiebreaker_verified_by')
        : (isHomeTeam ? 'home_team_verified_by' : 'away_team_verified_by');

      // Optimistically update the UI immediately
      const queryKey = [...queryKeys.matches.detail(matchId), 'leagueSettings'];

      queryClient.setQueryData(queryKey, (oldData: MatchWithLeagueSettings | undefined) => {
        if (!oldData) return oldData;
        return {
          ...oldData,
          [updateField]: memberId,
        };
      });

      // Update database
      const { error } = await supabase
        .from('matches')
        .update({ [updateField]: memberId })
        .eq('id', matchId);

      if (error) throw error;

      // Don't refetch - realtime subscription will handle it for all users
      // This prevents race condition where refetch gets stale data
    } catch (err) {
      logger.error('Error verifying scores', { error: err instanceof Error ? err.message : String(err) });
      toast.error(`Failed to verify scores: ${(err as Error).message}`);
      // Rollback optimistic update on error
      queryClient.invalidateQueries({
        queryKey: [...queryKeys.matches.detail(matchId), 'leagueSettings'],
      });
    } finally {
      setIsVerifying(false);
    }
  };

  /**
   * Get display name for a player (nickname or first name)
   * Uses function from useMatchScoring hook
   */
  const getPlayerDisplayName = getPlayerDisplayNameFromHook;

  /**
   * Resolve the loser's display name for the currently-open scoring modal.
   * The modal opens with a winner already selected; the loser is whichever
   * player on that game's row is NOT the winner. Used by the scoring modal
   * to surface attribution disclosure ("Recorded as [Loser Name]") on
   * loss-cause events like Win-by-forfeit.
   *
   * Returns null when scoringGame is null (modal closed), the game record
   * isn't loaded yet, or the loser's player_id is unavailable. Modal
   * gracefully omits the attribution text in those cases.
   */
  const loserPlayerName = (() => {
    if (!scoringGame) return null;
    const game = gameResults.get(scoringGame.gameNumber);
    if (!game) return null;
    const loserPlayerId =
      scoringGame.winnerPlayerId === game.home_player_id
        ? game.away_player_id
        : game.home_player_id;
    return loserPlayerId ? getPlayerDisplayName(loserPlayerId) : null;
  })();

  /**
   * Get player stats (wins/losses) for a specific player and position
   * For 5v5: Filters by position to handle double duty players correctly
   * For 3v3: Position parameter ignored (uses getPlayerStatsUtil)
   *
   * @param playerId - Player's member ID
   * @param position - Lineup position (1-5) for 5v5
   * @param playerIsHomeTeam - Whether this specific player is on home team (true) or away team (false)
   */
  const getPlayerStats = (playerId: string, position?: number, playerIsHomeTeam?: boolean) => {
    // For 5v5 with position specified, use position-aware function
    if (position !== undefined && leaguePrefs?.lineup_size === 5 && playerIsHomeTeam !== undefined) {
      return getPlayerStatsByPosition(playerId, position, playerIsHomeTeam, gameResults);
    }
    // For 3v3 or no position specified, use original util
    return getPlayerStatsUtil(playerId, gameResults);
  };

  /**
   * Set of player IDs who have already played a completed game (assigned to a
   * game with a winner). Mirrors the server's swap guard exactly, so the
   * scoreboard's Swap Player gate and the RPC agree on who is swappable.
   */
  const playersWithCompletedGames = useMemo(() => {
    const played = new Set<string>();
    gameResults.forEach((game) => {
      if (!game.winner_player_id) return;
      if (game.home_player_id) played.add(game.home_player_id);
      if (game.away_player_id) played.add(game.away_player_id);
    });
    return played;
  }, [gameResults]);

  /**
   * Resolution toast for the swap INITIATOR. When my own lineup's pending
   * request clears (swap_position goes from set -> null), read the outcome
   * from swap_last_resolution and surface it. Fires only on the initiator's
   * client — the approver's own lineup never held a pending swap. Driven by
   * the userLineup snapshot changing (realtime tick or refetch), so it works
   * without a dedicated realtime callback.
   */
  const prevUserSwapPosition = useRef<number | null>(userLineup?.swap_position ?? null);
  useEffect(() => {
    const prev = prevUserSwapPosition.current;
    const curr = userLineup?.swap_position ?? null;
    if (prev != null && curr == null) {
      const resolution = (
        userLineup as unknown as { swap_last_resolution?: { kind?: string } | null }
      )?.swap_last_resolution;
      if (resolution?.kind === 'approved') {
        toast.success('Lineup change approved — lineup recalibrated');
      } else if (resolution?.kind === 'denied') {
        toast.error('Lineup change declined');
      }
    }
    prevUserSwapPosition.current = curr;
  }, [userLineup]);

  /**
   * Add to confirmation queue (from useMatchScoring hook)
   */
  const addToConfirmationQueue = addToConfirmationQueueFromHook;

  // Stabilize the match shape passed to mutations + downstream realtime
  // hooks. Phase 5 Unit 5.5 introduced per-game writes to the matches
  // row (running-totals updates), which makes matchQuery refetch on
  // every confirmation. Without this memo, every refetch produces a
  // new `match` object identity → callback identities change → the
  // realtime hook resubscribes → same event re-fires → flashing loop.
  // The mutations hook only needs id + home_team_id + away_team_id;
  // memoize on those primitives so identity is stable across refetches
  // that don't change them.
  const stableMatchId = match?.id;
  const stableHomeTeamId = match?.home_team_id;
  const stableAwayTeamId = match?.away_team_id;
  const stableMatchForMutations = useMemo(
    () =>
      // A loaded match always has all three, so this equals the old `match ?` test.
      stableMatchId && stableHomeTeamId && stableAwayTeamId
        ? {
            id: stableMatchId,
            home_team_id: stableHomeTeamId,
            away_team_id: stableAwayTeamId,
          }
        : null,
    [stableMatchId, stableHomeTeamId, stableAwayTeamId],
  );

  // Use mutations hook for all database operations
  const mutations = useMatchScoringMutations({
    match: stableMatchForMutations,
    leagueId: match?.league?.id ?? null,
    gameResults,
    homeLineup,
    awayLineup,
    userTeamId,
    memberId: memberId || null,
    // gameType,
    autoConfirm,
    addToConfirmationQueue,
    getPlayerDisplayName,
  });

  // Store mutations in ref for use in real-time subscription callback
  mutationsRef.current = mutations;

  // Many-eyes Unit 4: pre-derive the per-person prompt context from
  // gameConfirmations + my memberId. The scan reads it via a cheap Set/Map
  // lookup per game (one pass over confirmations here, O(1) per game below).
  // Staleness is in the SAFE direction: a stale confirmations cache only
  // causes RE-prompts (the append's no-exact-dup guard absorbs them) — it
  // can never LOSE a prompt, preserving Layer-1's "delay possible, loss
  // impossible" guarantee on the data-derived handoff.
  const personalCtx = useMemo(
    () => buildPersonalConfirmContext(gameConfirmations, memberId ?? null),
    [gameConfirmations, memberId]
  );

  // Many-eyes Unit 5: per-game dissents (a vouch differs from the official
  // result). Pure derivation over the games + confirmations; the helper
  // already scopes confirms to those newer than the latest 'vacate' marker
  // so a vacate-and-rescore can't falsely flag pre-rescore agreers.
  const dissents = useMemo(() => {
    const gamesForDissent: GameForDissent[] = Array.from(gameResults.values()).map(
      (g) => ({
        game_id: g.id,
        game_number: g.game_number,
        hasWinner: !!g.winner_player_id,
        winner_team_id: g.winner_team_id,
        winner_player_id: g.winner_player_id,
        break_and_run: g.break_and_run,
        golden_break: g.golden_break,
        break_fouled: g.break_fouled,
        runout: g.runout,
        win_by_forfeit: g.win_by_forfeit,
        early_eight: g.early_eight,
        winner_value: g.winner_value,
        loser_value: g.loser_value,
      })
    );
    return deriveDissents(gamesForDissent, gameConfirmations);
  }, [gameResults, gameConfirmations]);

  // Show each flag only to the dissenter's TEAM (per brainstorm R8). My side is
  // 'home' when my team id matches the match's home team. A dissent surfaces if
  // any of its dissenters share my side.
  const visibleDissents = useMemo(() => {
    if (!match || !userTeamId) return [];
    const mySide: 'home' | 'away' =
      userTeamId === match.home_team_id ? 'home' : 'away';
    return dissents.filter((d) => d.dissenters.some((diss) => diss.side === mySide));
  }, [dissents, userTeamId, match]);

  // Many-eyes Amendment F: cleared games where two initiators disagreed.
  // Shown to EVERYONE (not filtered by side) — the integrity risk is high
  // enough that all devices should see it, not just the dissenter's team.
  const disputes = useMemo(() => {
    const gamesForDispute: GameForDispute[] = Array.from(gameResults.values()).map(
      (g) => ({
        game_id: g.id,
        game_number: g.game_number,
        hasWinner: !!g.winner_player_id,
      })
    );
    return deriveDisputes(gamesForDispute, gameConfirmations);
  }, [gameResults, gameConfirmations]);

  // Has MY side already verified the match end? If so, my team has finalized
  // its acceptance of the result and there is nothing left for me to vouch on.
  // Used to suppress the per-game confirmation backlog for someone opening an
  // already-finalized match — e.g. a rostered player who joins after the match
  // is over would otherwise be marched through a confirm prompt for every game
  // they never witnessed (Ed's 18-game case: his side had confirmed the match
  // end; only the opposing team's match-end confirmation was still outstanding).
  // Reads both the regular and tiebreaker verified_by columns. This fires only
  // at the very end of a match, so the mid-match self-healing prompt (a refresh
  // during live scoring) is unaffected — verified_by is still null then.
  const iAmHome = !!match && userTeamId === match.home_team_id;
  const mySideVerifiedMatchEnd =
    !!match &&
    (iAmHome
      ? !!match.home_team_verified_by ||
        !!match.home_tiebreaker_verified_by
      : !!match.away_team_verified_by ||
        !!match.away_tiebreaker_verified_by);

  // ── State-derived confirmation + vacate handoff ─────────────────────────
  // Neither prompt may depend on catching a live realtime message. On every
  // games change (initial load, realtime tick, catch-up refetch, or the
  // degraded polling fallback), scan for games that need MY action and surface
  // the right prompt — so a dropped/missed event (StrictMode remount, socket
  // blip, refresh) can delay the prompt by a few seconds but can never lose it.
  // Two kinds of pending action, both derived from the row:
  //   • the opponent scored a game I haven't (PERSONALLY) confirmed → confirm prompt
  //     (Phase 2 per-person: each confirming-side member is prompted until
  //     they personally vouch, so several can tap to confirm — many-eyes)
  //   • the opponent asked to vacate (undo) a game                  → vacate prompt
  // Realtime stays the fast path; this is the self-healing backstop. Deduped
  // against the queue, the open modal, the game I'm editing, my own in-flight
  // vacate requests, and games I just acted on (handledConfirmations).
  useEffect(() => {
    if (!userTeamId || !match) return;
    gameResults.forEach((game) => {
      const action = decidePendingAction(
        game,
        userTeamId,
        match.home_team_id,
        autoConfirm,
        personalCtx
      );
      if (action === 'none') {
        // Server caught up (confirmed/vacated/denied) — re-arm for next time,
        // including clearing any dismiss so a re-score brings a fresh prompt.
        handledConfirmations.current.delete(game.game_number);
        dismissedConfirmations.current.delete(game.game_number);
        return;
      }
      // "I'm Not Scoring": suppress every auto prompt (confirm, vacate, and
      // auto-confirm). No modal, no auto-vouch, no auto-deny — just silence.
      // Deliberate engagement still works: tapping a game to peek-and-confirm,
      // or tapping a player to score, both go through their own handlers, not
      // this scan. Placed after the 'none' re-arm so that bookkeeping still
      // runs while the person is opted out.
      if (notScoring) return;
      if (confirmationGame?.gameNumber === game.game_number) return; // showing
      if (confirmationQueue.some((c) => c.gameNumber === game.game_number)) return; // queued
      if (editingGame?.gameNumber === game.game_number) return; // I'm editing it
      // Amendment H: my own initiator modal is open for this game — my submit
      // will trigger Amendment D's race-handling, so don't stack a confirm prompt.
      if (scoringGame?.gameNumber === game.game_number) return;
      if (myVacateRequests.current.has(game.game_number)) return; // my own action
      if (handledConfirmations.current.has(game.game_number)) return; // just acted
      if (dismissedConfirmations.current.has(game.game_number)) return; // dismissed this session
      // My team has already verified the match end → don't surface the confirm
      // backlog (I may not have witnessed these games; my side has signed off).
      // Vacate is deliberately still allowed through — an opponent-initiated
      // undo is a live correction, not a stale prompt.
      if (mySideVerifiedMatchEnd && action !== 'vacate') return;

      if (action === 'vacate') {
        // Vacating is destructive — always a human decision, never auto.
        addToConfirmationQueueFromHook(buildVacateConfirmationItem(game, players));
      } else if (action === 'autoconfirm') {
        // The single auto-confirm site (the realtime fast-path defers to here).
        // Mark handled BEFORE the async write so a refetch in the propagation
        // window can't re-fire it; clear it back out if the write fails so the
        // game re-arms instead of silently sticking unconfirmed.
        const gameNumber = game.game_number;
        handledConfirmations.current.add(gameNumber);
        void mutationsRef.current
          // autoConfirmed=true: scan-fired, no modal — recorded as the
          // integrity metric on the vouch row (never affects officiality).
          ?.confirmOpponentScore(gameNumber, false, true)
          .then((ok) => {
            if (!ok) handledConfirmations.current.delete(gameNumber);
          });
      } else {
        addToConfirmationQueueFromHook(buildConfirmationItem(game, players));
      }
    });
    // handledConfirmations / mutationsRef are local refs (stable). myVacateRequests
    // is a ref too, but it comes from a hook, so the lint rule can't see that;
    // listing it is accurate and never re-runs anything (a ref's identity is fixed).
  }, [
    myVacateRequests,
    gameResults,
    userTeamId,
    match,
    mySideVerifiedMatchEnd,
    confirmationGame,
    confirmationQueue,
    editingGame,
    scoringGame,
    autoConfirm,
    notScoring,
    players,
    personalCtx,
    addToConfirmationQueueFromHook,
  ]);

  /**
   * Handle player button click to score a game
   * Delegates to mutations hook
   */
  const handlePlayerClick = (
    gameNumber: number,
    playerId: string,
    playerName: string,
    teamId: string
  ) => {
    mutations.handlePlayerClick(
      gameNumber,
      playerId,
      playerName,
      teamId,
      (game) => {
        setScoringGame(game);
        setBreakAndRun(false);
        setGoldenBreak(false);
      },
      // This callback is only invoked from handlePlayerClick's auto-confirm
      // branch, so the vouch is auto-confirmed (metric only).
      (gameNumber) => mutations.confirmOpponentScore(gameNumber, false, true)
    );
  };

  /**
   * Handle swap player action from scoreboard.
   * Opens modal to select replacement player and request lineup change.
   * Only available for players who haven't played any games yet (0 wins, 0 losses).
   *
   * @param playerId - The player ID to swap out
   * @param position - The lineup position (1-5) of the player
   */
  const handleSwapPlayer = (playerId: string, position: number) => {
    // Full name (not nickname) so the swap modal clearly identifies who's leaving.
    const playerName = getPlayerFullNameById(playerId, players);
    setLineupChangeData({ playerId, playerName, position });
  };

  /**
   * Handle lineup change request submission
   * Sends request to opponent for approval
   */
  const handleLineupChangeRequest = async (newPlayerId: string) => {
    if (!userLineup || !lineupChangeData || !memberId) return;

    // Get the new player's handicap from the cached handicaps (calculated via usePlayerHandicaps)
    // This uses TanStack Query caching - likely already calculated from lineup page
    const newPlayerHandicap = rosterHandicaps.get(newPlayerId)?.value ?? 0;

    requestLineupChangeMutation.mutate({
      lineupId: userLineup.id,
      position: lineupChangeData.position,
      newPlayerId,
      newPlayerHandicap,
      memberId,
    });
  };

  /**
   * Handle approving the opponent's lineup change request.
   * Any scorekeeper on the match may approve; memberId is recorded for audit.
   */
  const handleApproveLineupChange = () => {
    if (!opponentLineup || !memberId) return;
    approveLineupChangeMutation.mutate({ lineupId: opponentLineup.id, memberId });
  };

  /**
   * Handle denying the opponent's lineup change request.
   * Any scorekeeper on the match may deny; memberId is recorded for audit.
   */
  const handleDenyLineupChange = () => {
    if (!opponentLineup || !memberId) return;
    denyLineupChangeMutation.mutate({ lineupId: opponentLineup.id, memberId });
  };

  // Early returns for loading/error states.
  // Match-prepared readiness is handled upstream by MatchPhaseGuard
  // (see src/player/match/MatchPhaseGuard.tsx). The guard only
  // renders this body when matches.status='in_progress', so the prior
  // 10-retry waiting loop here was redundant once the guard wired in
  // and is now removed.

  // Tied match whose tiebreak lineups still need setting → send this team to
  // the lineup page. Backstop for the phone that loses the completion race
  // (see the hook's header). Called before the early returns below so the
  // hook order stays fixed.
  useTiebreakLineupRedirect({
    matchId,
    status: match?.status,
    matchResult: match?.match_result,
    tiebreakerGamesExist: Array.from(gameResults.values()).some((g) => g.is_tiebreaker),
    record: tiebreakRecord,
    refetchRecord: tiebreakQuery.refetch,
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-muted flex items-center justify-center">
        <div className="text-center">
          <div className="text-lg font-semibold text-foreground">
            Loading match...
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    // The "lineups must be locked" branch that used to navigate back to
    // /match/:id/lineup from here was deleted: the route guard
    // (MatchPhaseGuard) is now the authoritative redirect mechanism, and
    // calling navigate() during render is a React anti-pattern that
    // could create an oscillating /score↔/lineup loop if matches.status
    // happens to be 'in_progress' while a lineup is unlocked. Surface
    // any error here as the regular error card; the guard handles
    // routing on the next mount.
    return (
      <div className="min-h-screen bg-muted flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="text-lg font-semibold text-destructive mb-2">
                Error
              </div>
              <div className="text-foreground mb-4">{error}</div>
              <Button loadingText="none" onClick={() => navigate(-1)}>Go Back</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Match-prepared data is guaranteed by MatchPhaseGuard before this
  // body renders. If a downstream query genuinely fails (network, RLS,
  // server error), the guard's MatchTransitionRecovery surface fires
  // — not a bespoke error card here.
  //
  // The narrowing return below mostly satisfies TypeScript: with the
  // guard upstream, none of these should be null in practice. If they
  // somehow are, render a brief loading spinner so the body doesn't
  // attempt to deref nulls. This is a fallback, not a normal path.
  if (!match || !homeLineup || !awayLineup || !homeThresholds || !awayThresholds) {
    return (
      <div className="min-h-screen bg-muted flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-info mx-auto" />
        </div>
      </div>
    );
  }

  // Filter games based on mode (normal vs tiebreaker)
  // Only switch to tiebreaker mode when ALL conditions are met:
  // 1. Match result is 'tie'
  // 2. Both TIEBREAK lineups are locked (captains chose their order)
  // 3. Tiebreaker games exist
  // This ensures MatchEndVerification stays mounted during tie verification.
  //
  // (2) reads the tiebreak record, NOT the match lineups. The match lineups
  // are never unlocked for a tiebreaker any more (requirement D0), so their
  // lock flags are true throughout and would flip this on the instant the
  // tiebreak games exist — before anyone had picked an order.
  const tiebreakerGamesExist = Array.from(gameResults.values()).some(g => g.is_tiebreaker);
  const tiebreakLineups = tiebreakRecord?.match_tiebreaker_lineups ?? [];
  const bothLineupsLocked =
    tiebreakLineups.length >= 2 && tiebreakLineups.every((l) => l.locked);
  const isTiebreakerMode = match.match_result === 'tie' && bothLineupsLocked && tiebreakerGamesExist;
  // Tiebreak games are picked by their flag, not by game number, so any
  // lineup geometry (not just 3v3's 19-21) works.
  const filteredGameResults = isTiebreakerMode
    ? new Map(Array.from(gameResults.entries()).filter(([, game]) => game.is_tiebreaker))
    : gameResults;

  // Lineup size and win condition come from the resolved preferences.
  // Per Unit 5 of the unified-scoreboard plan, the dispatch never branches
  // on `lineup_size === 5` or `handicap_type === 'fargo'` — those would
  // re-introduce the n×m matrix the modular system kills. The unified
  // scoreboard renders for any lineup_size + win_condition + calculator
  // combination, including off-preset combos.
  const lineupSize = leaguePrefs?.lineup_size ?? 5;
  const winCondition = leaguePrefs?.win_condition ?? 'games';

  // Team stats (wins / losses) for the scoreboard. Wins read from match-row
  // running totals; losses are derived (no _games_lost column on match).
  const homeStats = getTeamStats(match.home_team_id, filteredGameResults);
  const awayStats = getTeamStats(match.away_team_id, filteredGameResults);

  // Per-player points closure — passed to UnifiedScoreboard ONLY when the
  // active calculator is per-game (e.g. accumulated_per_game). For aggregate
  // calculators the closure is unused; the player drawer hides the per-player
  // P column entirely. Per Ed's framing during review: "if each player earns
  // points then show points; if it's team-based then don't show it."
  const calculatorName = match.system_snapshot?.points_calculator;
  const activeCalculator = calculatorName ? getCalculator(calculatorName) : null;
  const isPerGameCalculator = activeCalculator?.kind === 'per_game';
  const fargoOverrides =
    match.system_snapshot?.overrides ?? leaguePrefs?.system_overrides ?? {};
  const fargoWinnerPoints =
    typeof fargoOverrides.winner_points === 'number'
      ? fargoOverrides.winner_points
      : 10;
  const getPlayerPoints = (
    playerId: string,
    position: number,
    playerIsHomeTeam: boolean,
  ): number => {
    let total = 0;
    for (const game of filteredGameResults.values()) {
      if (!game.winner_team_id) continue;
      const positionField = playerIsHomeTeam ? game.home_position : game.away_position;
      const idField = playerIsHomeTeam ? game.home_player_id : game.away_player_id;
      if (idField !== playerId) continue;
      if (positionField !== position) continue;
      const teamId = playerIsHomeTeam ? match.home_team_id : match.away_team_id;
      if (game.winner_team_id === teamId) {
        total += fargoWinnerPoints;
      } else if (game.loser_value !== null && game.loser_value !== undefined) {
        total += game.loser_value;
      }
    }
    return total;
  };

  return (
    <div className="h-screen flex flex-col bg-muted">
      {/* Header with back button, team name, and auto-confirm */}
      <div className="bg-card border-b px-4 py-2">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/my-teams')}
            className="flex items-center gap-1"
          >
            <ArrowLeft className="h-4 w-4" />
            My Teams
          </Button>
          {/* Team Name */}
          <div className="text-lg font-semibold text-foreground">
            {isHomeTeam ? match.home_team?.team_name : match.away_team?.team_name}
          </div>
          <div className="flex items-center gap-2">
            {/* Calm connection indicator — renders nothing while healthy, a
                quiet "catching up" pill while degraded, one calm note on a
                sustained outage. Active scorer only (this is the scoring page). */}
            <ConnectionIndicator health={connectionHealth} />
            {/* Settings gear — houses Auto-Confirm, I'm-Not-Scoring, and the
                game-order toggle (the corner was too cramped for inline
                controls). */}
            <ScoringSettingsMenu
              autoConfirm={autoConfirm}
              onAutoConfirmChange={setAutoConfirm}
              notScoring={notScoring}
              onNotScoringChange={setNotScoring}
              displayMode={displayMode}
              onToggleDisplayMode={toggleDisplayMode}
            />
          </div>
        </div>
      </div>

      {/* Table Number Bar — clickable to change. Hosts the scoring-tips info
          button on the LEFT (mirrors the spectator "Live" link on the right
          for visual balance) and the spectator link on the right when we
          have a league ID. */}
      <TableNumberBar
        matchId={matchId!}
        tableNumber={match.assigned_table_number}
        spectatorLeagueId={match.league?.id ?? null}
        leftSlot={
          <InfoButton title="Scoring Tips">
            <p className="text-sm mb-2">
              <strong>Player Stats:</strong> Tap either team name to view individual player
              stats for the lineup. Tap again to close.
            </p>
            <p className="text-sm mb-2">
              <strong>Thresholds:</strong> The win/tie/lose thresholds appear inside the player
              drawer alongside the team rows.
            </p>
            <p className="text-sm">
              <strong>Calculator hints:</strong> Markers like "Milestone bonus" come from the
              league's points calculator. They appear only when the calculator declares them.
            </p>
          </InfoButton>
        }
      />

      {/* Initiator-side waiting banner — visible to the scorekeeper who opened
          a swap while it awaits the opponent's approval. Auto-clears when the
          request resolves (swap_position returns to null) and a resolution
          toast fires. */}
      {userLineup?.swap_position ? (
        <LineupSwapWaitingBanner
          show
          position={userLineup.swap_position}
          newPlayerName={
            userLineup.swap_new_player_id
              ? getPlayerDisplayName(userLineup.swap_new_player_id)
              : 'a substitute'
          }
          opponentLabel={
            isHomeTeam
              ? match.away_team?.team_name || 'the opponent'
              : match.home_team?.team_name || 'the opponent'
          }
        />
      ) : null}

      {/* Scoreboard — Fixed at top.
          Unit 5 of the unified-scoreboard plan collapsed the prior 4-branch
          ternary (3v3 / 5v5 / 10-7 / tiebreaker) into a single dispatch:
          tiebreaker stays separate (different game-set semantics), all
          regular play flows through UnifiedScoreboard which adapts via
          win_condition + points_calculator + lineup_size from the snapshot. */}
      {isTiebreakerMode && tiebreakRecord ? (
        <TiebreakerScoreboard
          match={{
            ...match,
            home_team_verified_by: match.home_team_verified_by ?? null,
            away_team_verified_by: match.away_team_verified_by ?? null,
          }}
          gameResults={filteredGameResults}
          isHomeTeam={isHomeTeam ?? false}
          onVerify={isHomeTeam === null ? undefined : handleVerify}
          isVerifying={isVerifying}
          gameType={gameType}
          gamesNeeded={tiebreakRecord.games_needed}
        />
      ) : (
        <UnifiedScoreboard
          match={{
            ...match,
            home_team_verified_by: match.home_team_verified_by ?? null,
            away_team_verified_by: match.away_team_verified_by ?? null,
          }}
          homeLineup={homeLineup}
          awayLineup={awayLineup}
          homeThresholds={homeThresholds}
          awayThresholds={awayThresholds}
          homeLosses={homeStats.losses}
          awayLosses={awayStats.losses}
          allGamesComplete={allGamesComplete}
          isHomeTeam={isHomeTeam ?? false}
          onVerify={isHomeTeam === null ? undefined : handleVerify}
          isVerifying={isVerifying}
          gameType={gameType}
          winCondition={winCondition}
          lineupSize={lineupSize}
          pointsCalculator={leaguePrefs?.points_calculator ?? null}
          getPlayerDisplayName={getPlayerDisplayName}
          getPlayerStats={getPlayerStats}
          onSwapPlayer={handleSwapPlayer}
          hasPlayerPlayed={(playerId) => playersWithCompletedGames.has(playerId)}
          // Per-player points only for per-game calculators (e.g.
          // accumulated_per_game for Fargo 10-7). Aggregate calculators
          // (linear_above_threshold, accumulate_with_milestone_jumps)
          // get undefined here, hiding the P column entirely.
          getPlayerPoints={isPerGameCalculator ? getPlayerPoints : undefined}
        />
      )}

      {/* Many-eyes Layer-2 / Amendment F + G: persistent dispute banner +
          tap-to-see-conflicts detail modal. Auto-cleared games (two initiators
          disagreed via Amendment D) surface here — loud, visible to everyone,
          ordered above dissent flags because the integrity risk is higher.
          Tapping a row opens the side-by-side detail modal (Amendment G).
          Re-scoring happens via the normal player-tap flow in the games list
          (the modal is informational; no Re-score button by design). */}
      <DisputeBanner
        disputes={disputes}
        onDisputeClick={setDisputeDetailGameId}
      />
      <DisputeDetailModal
        dispute={
          disputeDetailGameId
            ? disputes.find((d) => d.game_id === disputeDetailGameId) ?? null
            : null
        }
        onOpenChange={(open) => {
          if (!open) setDisputeDetailGameId(null);
        }}
        getPlayerDisplayName={getPlayerDisplayName}
      />

      {/* Many-eyes Layer-2 / Unit 6: peek-and-confirm dialog. Opened when
          the viewer taps a confirmed game row in GamesList. Shows the
          recorded result + Confirm (add my vouch as an extra witness via
          confirmOpponentScore — Amendment I's 3-step check makes this
          safe and Phase 1's helper appends my row regardless). */}
      {(() => {
        const peekGame = peekGameNumber !== null ? gameResults.get(peekGameNumber) : null;
        if (peekGameNumber === null || !peekGame || !peekGame.winner_player_id) {
          // Render with null gameNumber so the dialog is closed; covers the
          // case where the game was vacated between tap and render.
          return (
            <PeekConfirmDialog
              gameNumber={null}
              winnerPlayerName=""
              recordedResult={{
                winner_team_id: null,
                winner_player_id: null,
                break_and_run: false,
                golden_break: false,
                break_fouled: false,
                runout: false,
                win_by_forfeit: false,
                early_eight: false,
                winner_value: null,
                loser_value: null,
              }}
              alreadyVouched={false}
              onOpenChange={(open) => {
                if (!open) setPeekGameNumber(null);
              }}
              onConfirm={() => {}}
            />
          );
        }
        return (
          <PeekConfirmDialog
            gameNumber={peekGameNumber}
            winnerPlayerName={getPlayerDisplayName(peekGame.winner_player_id)}
            recordedResult={{
              winner_team_id: peekGame.winner_team_id,
              winner_player_id: peekGame.winner_player_id,
              break_and_run: peekGame.break_and_run,
              golden_break: peekGame.golden_break,
              break_fouled: peekGame.break_fouled,
              runout: peekGame.runout,
              win_by_forfeit: peekGame.win_by_forfeit,
              early_eight: peekGame.early_eight,
              winner_value: peekGame.winner_value,
              loser_value: peekGame.loser_value,
            }}
            alreadyVouched={personalCtx.myVouchedGameIds.has(peekGame.id)}
            onOpenChange={(open) => {
              if (!open) setPeekGameNumber(null);
            }}
            onConfirm={() => {
              // Fire the same confirm path the live prompt uses. Amendment I's
              // 3-step check covers correctness; the append helper records my
              // row as an extra witness even when the officiality column is
              // already set (`.is(null)` no-op). Close the dialog on success.
              void mutationsRef.current?.confirmOpponentScore(peekGameNumber);
              setPeekGameNumber(null);
            }}
          />
        );
      })()}

      {/* Many-eyes Layer-2 / Unit 5: team-visible dissent flag.
          One flag per game with a differing vouch from my side; calm
          conversation prompt — never blocks scoring, never auto-changes
          a result. Correction path is the existing vacate-and-rescore. */}
      {visibleDissents.length > 0 && (
        <div className="mb-3 space-y-2">
          {visibleDissents.map((d) => {
            // The recorded (official) result the flag asks people to verify
            // comes from the match_games row — same source the rest of the
            // scoring UI shows.
            const official = gameResults.get(d.game_number);
            if (!official || !official.winner_player_id) return null;
            return (
              <DissentFlag
                key={d.game_id}
                gameNumber={d.game_number}
                recordedResult={{
                  winner_team_id: official.winner_team_id,
                  winner_player_id: official.winner_player_id,
                  break_and_run: official.break_and_run,
                  golden_break: official.golden_break,
                  break_fouled: official.break_fouled,
                  runout: official.runout,
                  win_by_forfeit: official.win_by_forfeit,
                  early_eight: official.early_eight,
                  winner_value: official.winner_value,
                  loser_value: official.loser_value,
                }}
                winnerPlayerName={getPlayerDisplayName(official.winner_player_id)}
                agreeingConfirmerNames={d.agreeingConfirmers.map((a) =>
                  getPlayerDisplayName(a.confirmer_id)
                )}
                disagreeingConfirmerNames={d.dissenters.map((diss) =>
                  getPlayerDisplayName(diss.confirmer_id)
                )}
              />
            );
          })}
        </div>
      )}

      {/* Game list section - ALL data from database */}
      <GamesList
        gameResults={filteredGameResults}
        getPlayerDisplayName={getPlayerDisplayName}
        onGameClick={handlePlayerClick}
        // Many-eyes Unit 6: tapping a player name on a fully-confirmed
        // row opens the peek dialog (review the recorded result + add
        // my vouch as an extra witness).
        onPeekClick={setPeekGameNumber}
        onVacateClick={(gameNumber, winnerName) => {
          setEditingGame({
            gameNumber,
            currentWinnerName: winnerName,
          });
        }}
        onVacateRequestClick={(gameNumber, winnerName) => {
          // When opponent clicks "Vacate Request" button, open confirmation dialog.
          // Forward every scored field so the dialog can show the full detail.
          const game = gameResults.get(gameNumber);
          if (game) {
            setConfirmationGame({
              gameNumber,
              winnerPlayerName: winnerName,
              breakAndRun: game.break_and_run,
              goldenBreak: game.golden_break,
              breakFouled: game.break_fouled,
              runout: game.runout,
              winByForfeit: game.win_by_forfeit,
              earlyEight: game.early_eight,
              winnerValue: game.winner_value,
              loserValue: game.loser_value,
              isVacateRequest: true,
            });
          }
        }}
        homeTeamId={match.home_team_id}
        awayTeamId={match.away_team_id}
        totalGames={filteredGameResults.size}
        isHomeTeam={isHomeTeam}
        displayMode={displayMode}
        onToggleDisplayMode={toggleDisplayMode}
      />

      {/* Win Confirmation Modal */}
      <ScoringDialog
        open={scoringGame !== null}
        game={scoringGame}
        breakAndRun={breakAndRun}
        goldenBreak={goldenBreak}
        goldenBreakCountsAsWin={goldenBreakCountsAsWin}
        gameType={gameType}
        handicapType={handicapType}
        pointsCalculator={resolvedPointsCalculator}
        pointsCalculatorParams={resolvedPointsCalculatorParams}
        breakFouled={breakFouled}
        winByForfeit={winByForfeit}
        runout={runout}
        earlyEight={earlyEight}
        loserValue={loserValue}
        winnerValue={winnerValue}
        loserPlayerName={loserPlayerName}
        onBreakAndRunChange={(checked) => {
          setBreakAndRun(checked);
          if (checked) setGoldenBreak(false);
        }}
        onGoldenBreakChange={(checked) => {
          setGoldenBreak(checked);
          if (checked) setBreakAndRun(false);
        }}
        onBreakFouledChange={setBreakFouled}
        onWinByForfeitChange={setWinByForfeit}
        onRunoutChange={setRunout}
        onEarlyEightChange={setEarlyEight}
        onLoserValueChange={setLoserValue}
        onWinnerValueChange={setWinnerValue}
        onCancel={() => {
          setScoringGame(null);
          setBreakAndRun(false);
          setGoldenBreak(false);
          setBreakFouled(false);
          setWinByForfeit(false);
          setRunout(false);
          setEarlyEight(false);
          setLoserValue(null);
          setWinnerValue(null);
        }}
        onConfirm={() => {
          if (scoringGame) {
            // Amendment J: mark this game as "I just acted on it" BEFORE the
            // async submit. Closes the race window where (a) auto-clear runs
            // and `scoringGame` becomes null on success, (b) Amendment H's
            // guard no longer suppresses, (c) the realtime auto-clear update
            // hasn't reached this device yet, so `gameResults` still shows
            // the (pre-clear) winner — and the data-derived scan would queue
            // a spurious confirm-opponent modal from that stale cache. The
            // scan already skips games in `handledConfirmations`; it
            // self-clears once realtime arrives and `action === 'none'` fires.
            handledConfirmations.current.add(scoringGame.gameNumber);
            // Return the save so Save Game stays disabled ("Saving...") until it
            // lands; a double tap on slow bar wifi would otherwise score twice.
            return mutations.handleConfirmScore(
              scoringGame,
              breakAndRun,
              goldenBreak,
              () => {
                setScoringGame(null);
                setBreakAndRun(false);
                setGoldenBreak(false);
                setBreakFouled(false);
                setWinByForfeit(false);
                setRunout(false);
                setEarlyEight(false);
                setLoserValue(null);
                setWinnerValue(null);
              },
              { breakFouled, runout, winByForfeit, earlyEight, winnerValue, loserValue }
            );
          }
        }}
      />

      {/* Opponent Confirmation Modal */}
      <ConfirmationDialog
        open={confirmationGame !== null}
        game={confirmationGame}
        gameType={gameType}
        onConfirm={(gameNumber, isVacateRequest) => {
          // Mark handled so the state-derived scan doesn't re-pop this game
          // during the ~500ms before the write propagates back; clear it again
          // if the write fails so the prompt re-arms instead of sticking.
          handledConfirmations.current.add(gameNumber);
          void mutations
            .confirmOpponentScore(gameNumber, isVacateRequest)
            .then((ok) => {
              if (!ok) handledConfirmations.current.delete(gameNumber);
            });
        }}
        onDeny={(gameNumber, isVacateRequest) => {
          handledConfirmations.current.add(gameNumber);
          void mutations
            .denyOpponentScore(gameNumber, isVacateRequest)
            .then((ok) => {
              if (!ok) handledConfirmations.current.delete(gameNumber);
            });
        }}
        onDismiss={(gameNumber) => {
          // Neither vouch nor wipe — just stop re-prompting this game this
          // session. onClose (below) closes the modal and lets the queue
          // advance to the next pending confirmation, if any.
          dismissedConfirmations.current.add(gameNumber);
        }}
        onClose={() => setConfirmationGame(null)}
      />

      {/* Vacate Winner Modal */}
      <EditGameDialog
        open={editingGame !== null}
        game={
          editingGame
            ? {
                gameNumber: editingGame.gameNumber,
                winnerPlayerName: editingGame.currentWinnerName,
                gameId: gameResults.get(editingGame.gameNumber)?.id || '',
              }
            : null
        }
        myVacateRequests={myVacateRequests.current}
        onVacate={async (gameNumber, gameId) => {
          try {
            // Track that I initiated this vacate request (to suppress my own confirmation modal)
            myVacateRequests.current.add(gameNumber);

            // Vacate request: Set vacate_requested_by flag
            // This preserves original confirmations while indicating vacate request
            const { error } = await supabase
              .from('match_games')
              .update({
                vacate_requested_by: isHomeTeam ? 'home' : 'away',
              })
              .eq('id', gameId);

            if (error) throw error;

            // Force refetch to update UI immediately (real-time subscription suppresses own updates)
            queryClient.invalidateQueries({ queryKey: queryKeys.matches.games(matchId || '') });
          } catch (err) {
            logger.error('Error requesting reset', { error: err instanceof Error ? err.message : String(err) });
            toast.error(`Failed to request reset: ${(err as Error).message}`);
          }
        }}
        onClose={() => setEditingGame(null)}
      />

      {/* Lineup Change Request Modal - for selecting replacement player */}
      {userLineup && (
        <LineupChangeModal
          isOpen={lineupChangeData !== null}
          currentPlayer={lineupChangeData ? {
            id: lineupChangeData.playerId,
            name: lineupChangeData.playerName,
            position: lineupChangeData.position,
          } : { id: '', name: '', position: 0 }}
          lineup={userLineup}
          teamRoster={teamRoster}
          getPlayerHandicap={(id) => rosterHandicaps.get(id)?.value ?? null}
          onSubmit={handleLineupChangeRequest}
          onCancel={() => setLineupChangeData(null)}
          isSubmitting={requestLineupChangeMutation.isPending}
        />
      )}

      {/* Lineup Change Approval Modal - shown when opponent requests a change */}
      <LineupChangeRequestModal
        isOpen={!!(opponentLineup?.swap_position)}
        requestingTeamName={isHomeTeam ? (match.away_team?.team_name || 'Opponent') : (match.home_team?.team_name || 'Opponent')}
        position={opponentLineup?.swap_position || 0}
        oldPlayerName={opponentLineup?.swap_position
          ? getPlayerFullNameById((opponentLineup as unknown as Record<string, string>)[`player${opponentLineup.swap_position}_id`], players)
          : ''}
        oldPlayerHandicap={opponentLineup?.swap_position
          ? ((opponentLineup as unknown as Record<string, number | null>)[`player${opponentLineup.swap_position}_handicap`] ?? null)
          : null}
        newPlayerName={opponentLineup?.swap_new_player_id
          ? getPlayerFullNameById(opponentLineup.swap_new_player_id, players)
          : ''}
        newPlayerHandicap={opponentLineup?.swap_new_player_handicap ?? null}
        onApprove={handleApproveLineupChange}
        onDeny={handleDenyLineupChange}
        isProcessing={approveLineupChangeMutation.isPending || denyLineupChangeMutation.isPending}
      />

    </div>
  );
}

/**
 * Public export. The route guard reads `matches.status` and dispatches
 * lineup vs scoring vs recovery; on a status flip it navigates the user
 * to the right surface. Children receive a compound `key` so cross-match
 * navigation and Hard Reset both fully remount this body.
 */
export function ScoreMatch() {
  return (
    <MatchPhaseGuard>
      <ScoreMatchBody />
    </MatchPhaseGuard>
  );
}
