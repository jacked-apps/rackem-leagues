/**
 * @fileoverview Tests for the approve surface (JoinRequestList + JoinRequestCard).
 *
 * Verifies the list scoping (empty state, league and team filters) and the
 * compact card (Ed 2026-12-28): "X asked to join <team>" with the actions on
 * the card; no placeholders → Add to team; placeholders → "has X played as one
 * of your placeholders?" with a pop-up listing only placeholders (best match,
 * similar names, captain spot first), the guarded "No, add as new" (which holds
 * even if the roster fails to load), and decline.
 * The requests feed, approve mutation, and team-roster feed are mocked.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import type {
  ApproverJoinRequest,
  TeamRosterMember,
} from '@/api/queries/teamJoin';

const mockUseRequests = vi.fn();
const mockMutate = vi.fn();
const mockUseRoster = vi.fn();

vi.mock('@/api/hooks/useTeamJoinRequests', () => ({
  useTeamJoinRequests: () => mockUseRequests(),
}));
vi.mock('@/api/hooks/useApproveJoinRequest', () => ({
  useApproveJoinRequest: () => ({ mutate: mockMutate, isPending: false }),
}));
vi.mock('@/api/hooks/useTeamRosterForApprover', () => ({
  useTeamRosterForApprover: (teamId: string | undefined) => mockUseRoster(teamId),
}));

import { JoinRequestList } from './JoinRequestList';

const baseReq: ApproverJoinRequest = {
  request_id: 'r1',
  team_id: 't1',
  team_name: 'The Break Room',
  league_id: 'lg1',
  league_name: 'Tuesday Eight-ball',
  requester_member_id: 'm1',
  requester_name: 'Jordan Quick',
  claimed_member_id: null,
  claimed_name: null,
  captain_name: 'Reggie Registered',
  captain_is_placeholder: false,
  has_open_placeholders: false,
  created_at: '2026-06-01T00:00:00Z',
};

/** Build a roster member with sane defaults. */
function member(over: Partial<TeamRosterMember>): TeamRosterMember {
  return {
    member_id: 'x',
    display_name: 'Someone',
    is_captain: false,
    is_registered: false,
    claimable: false,
    has_stats: false,
    ...over,
  };
}

/** Open the 'which placeholder?' pop-up from the card. */
function openPicker() {
  fireEvent.click(screen.getByRole('button', { name: 'Yes, pick who' }));
}

beforeEach(() => {
  vi.clearAllMocks();
  mockUseRequests.mockReturnValue({ data: [baseReq], isLoading: false });
  // Default: roster not loaded (only the placeholder pop-up fetches it).
  mockUseRoster.mockReturnValue({ data: undefined, isLoading: false, isError: false });
});

describe('JoinRequestList', () => {
  it('empty + emptyHint → stays visible with the title and hint (operator surface)', () => {
    mockUseRequests.mockReturnValue({ data: [], isLoading: false });
    render(<JoinRequestList title="Join requests" emptyHint="No pending join requests right now." />);
    expect(screen.getByText('Join requests')).toBeInTheDocument();
    expect(screen.getByText('No pending join requests right now.')).toBeInTheDocument();
  });

  it('leagueId filters the org-wide feed to that league only', () => {
    mockUseRequests.mockReturnValue({
      data: [
        baseReq,
        { ...baseReq, request_id: 'r2', requester_name: 'Pat Other', league_id: 'lg2' },
      ],
      isLoading: false,
    });
    render(<JoinRequestList leagueId="lg1" />);
    expect(screen.getByText('Jordan Quick')).toBeInTheDocument();
    expect(screen.queryByText('Pat Other')).not.toBeInTheDocument();
  });

  it("teamId shows only that team's requests (the team card's Join requests window)", () => {
    mockUseRequests.mockReturnValue({
      data: [
        baseReq,
        { ...baseReq, request_id: 'r2', requester_name: 'Pat Other', team_id: 't2' },
      ],
      isLoading: false,
    });
    render(<JoinRequestList teamId="t2" />);
    expect(screen.getByText('Pat Other')).toBeInTheDocument();
    expect(screen.queryByText('Jordan Quick')).not.toBeInTheDocument();
  });

  it('renders nothing when the feed is empty (no emptyHint)', () => {
    mockUseRequests.mockReturnValue({ data: [], isLoading: false });
    const { container } = render(<JoinRequestList />);
    expect(container).toBeEmptyDOMElement();
  });

  it('says who asked to join which team, plus the league, with the actions right there', () => {
    render(<JoinRequestList />);
    expect(screen.getByText('Jordan Quick').closest('p')).toHaveTextContent('Jordan Quick asked to join The Break Room');
    expect(screen.getByText('Tuesday Eight-ball')).toBeInTheDocument();
    expect(screen.queryByText(/accepted the invite/)).not.toBeInTheDocument();
    // Nothing to open first: the decision buttons are on the card.
    expect(screen.getByRole('button', { name: 'Decline' })).toBeInTheDocument();
    // No roster is loaded for the card itself.
    expect(mockUseRoster).not.toHaveBeenCalledWith('t1');
  });

  it('flags a still-placeholder captain on the card', () => {
    mockUseRequests.mockReturnValue({
      data: [{ ...baseReq, captain_is_placeholder: true }],
      isLoading: false,
    });
    render(<JoinRequestList />);
    expect(screen.getByText(/Captain spot still open/i)).toBeInTheDocument();
  });

  it('no placeholders → just "Add to team", one tap → add (no placeholder question)', () => {
    render(<JoinRequestList />);
    expect(screen.queryByText(/played as one of your placeholders/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Add to team' }));
    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({ requestId: 'r1', action: 'add' }),
      expect.anything(),
    );
  });

  it('with placeholders → asks "has Jordan Quick played as one of your placeholders?", guarded add only', () => {
    mockUseRequests.mockReturnValue({
      data: [{ ...baseReq, has_open_placeholders: true }],
      isLoading: false,
    });
    render(<JoinRequestList />);
    expect(screen.getByText('Has Jordan Quick played as one of your placeholders?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Yes, pick who' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'No, add as new' })).toBeInTheDocument();
    // The bare unguarded single-add must NOT be present when there's an open spot.
    expect(screen.queryByRole('button', { name: 'Add to team' })).not.toBeInTheDocument();
  });

  it('the pop-up lists only placeholders (not players already on the team), loading only once opened', () => {
    mockUseRequests.mockReturnValue({
      data: [{ ...baseReq, has_open_placeholders: true }],
      isLoading: false,
    });
    mockUseRoster.mockReturnValue({
      data: [
        member({ member_id: 'p1', display_name: 'Open Spot (PP)', claimable: true }),
        member({ member_id: 'm9', display_name: 'Already Here', is_registered: true }),
      ],
      isLoading: false,
      isError: false,
    });
    render(<JoinRequestList />);
    expect(mockUseRoster).not.toHaveBeenCalledWith('t1');
    openPicker();
    expect(mockUseRoster).toHaveBeenCalledWith('t1');
    expect(screen.getByRole('button', { name: /Open Spot \(PP\)/ })).toBeInTheDocument();
    expect(screen.queryByText('Already Here')).not.toBeInTheDocument();
  });

  it('the pop-up shows a spinner line while the placeholders load', () => {
    mockUseRequests.mockReturnValue({ data: [{ ...baseReq, has_open_placeholders: true }], isLoading: false });
    mockUseRoster.mockReturnValue({ data: undefined, isLoading: true, isError: false });
    render(<JoinRequestList />);
    openPicker();
    expect(screen.getByText('Loading your placeholders…')).toBeInTheDocument();
  });

  it('tapping a placeholder with a record confirms, then merges (replace + member id)', () => {
    mockUseRequests.mockReturnValue({
      data: [{ ...baseReq, has_open_placeholders: true }],
      isLoading: false,
    });
    mockUseRoster.mockReturnValue({
      data: [member({ member_id: 'p1', display_name: 'J. Quick (PP)', claimable: true, has_stats: true })],
      isLoading: false,
      isError: false,
    });
    render(<JoinRequestList />);
    openPicker();

    // Tap the name → "same person?" confirm, not an immediate merge.
    fireEvent.click(screen.getByRole('button', { name: /J\. Quick \(PP\)/ }));
    expect(mockMutate).not.toHaveBeenCalled();
    expect(screen.getByText(/Are these the same person/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Yes, same person/i }));
    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({ requestId: 'r1', action: 'replace', claimedMemberId: 'p1' }),
      expect.anything(),
    );
  });

  it('tapping a no-record placeholder confirms with plain "add" copy (no merge talk)', () => {
    mockUseRequests.mockReturnValue({
      data: [{ ...baseReq, has_open_placeholders: true }],
      isLoading: false,
    });
    mockUseRoster.mockReturnValue({
      data: [member({ member_id: 'p1', display_name: 'J. Quick (PP)', claimable: true, has_stats: false })],
      isLoading: false,
      isError: false,
    });
    render(<JoinRequestList />);
    openPicker();

    fireEvent.click(screen.getByRole('button', { name: /J\. Quick \(PP\)/ }));
    expect(screen.getByText(/^Add them to the team\?$/i)).toBeInTheDocument();
    expect(screen.queryByText(/same person/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Add to team$/i }));
    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({ requestId: 'r1', action: 'replace', claimedMemberId: 'p1' }),
      expect.anything(),
    );
  });

  it('marks the captain spot and seats the captain on connect', () => {
    mockUseRequests.mockReturnValue({
      data: [{ ...baseReq, has_open_placeholders: true, captain_is_placeholder: true }],
      isLoading: false,
    });
    mockUseRoster.mockReturnValue({
      data: [
        member({ member_id: 'p2', display_name: 'Other (PP)', claimable: true }),
        member({ member_id: 'cap', display_name: 'Cappy (PP)', is_captain: true, claimable: true }),
      ],
      isLoading: false,
      isError: false,
    });
    render(<JoinRequestList />);
    openPicker();

    const capBtn = screen.getByRole('button', { name: /Cappy \(PP\)/ });
    expect(capBtn).toHaveTextContent('captain spot');
    // With no best match or similar name, the captain spot comes first.
    const other = screen.getByRole('button', { name: /Other \(PP\)/ });
    expect(capBtn.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    fireEvent.click(capBtn);
    expect(screen.getByText(/Make them the captain\?/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Make captain$/i }));
    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({ requestId: 'r1', action: 'replace', claimedMemberId: 'cap' }),
      expect.anything(),
    );
  });

  it('a placeholder with a name close to theirs is marked "similar name" and listed first', () => {
    mockUseRequests.mockReturnValue({ data: [{ ...baseReq, has_open_placeholders: true }], isLoading: false });
    mockUseRoster.mockReturnValue({
      data: [
        member({ member_id: 'p1', display_name: 'Abe Adams', claimable: true }),
        member({ member_id: 'p2', display_name: 'Jordan Q.', claimable: true }),
      ],
      isLoading: false,
      isError: false,
    });
    render(<JoinRequestList />);
    openPicker();
    const close = screen.getByRole('button', { name: /Jordan Q\./ });
    const abe = screen.getByRole('button', { name: /Abe Adams/ });
    expect(close).toHaveTextContent('similar name');
    expect(abe).not.toHaveTextContent('similar name');
    expect(close.compareDocumentPosition(abe) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('footgun guard: "No, add as new" confirms before adding', () => {
    mockUseRequests.mockReturnValue({
      data: [{ ...baseReq, has_open_placeholders: true }],
      isLoading: false,
    });
    render(<JoinRequestList />);

    fireEvent.click(screen.getByRole('button', { name: 'No, add as new' }));
    // Not an immediate add — a deliberate confirm first.
    expect(mockMutate).not.toHaveBeenCalled();
    expect(screen.getByText(/add .* as a new player\?/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Add as new$/i }));
    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({ requestId: 'r1', action: 'add' }),
      expect.anything(),
    );
  });

  it('keeps the guard when the roster fails to load (no silent unguarded add)', () => {
    mockUseRequests.mockReturnValue({
      data: [{ ...baseReq, has_open_placeholders: true }],
      isLoading: false,
    });
    mockUseRoster.mockReturnValue({ data: undefined, isLoading: false, isError: true });
    render(<JoinRequestList />);
    openPicker();
    expect(screen.getByText(/Couldn.t load your placeholders/)).toBeInTheDocument();
    // Guarded action remains; the bare unguarded single-add must NOT appear.
    expect(screen.getByRole('button', { name: 'No, add as new', hidden: true })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add to team', hidden: true })).not.toBeInTheDocument();
  });

  it('Decline confirms before mutating', () => {
    render(<JoinRequestList />);
    fireEvent.click(screen.getByRole('button', { name: 'Decline' }));
    expect(mockMutate).not.toHaveBeenCalled();
    const declineButtons = screen.getAllByRole('button', { name: 'Decline' });
    fireEvent.click(declineButtons[declineButtons.length - 1]);
    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({ requestId: 'r1', action: 'decline' }),
      expect.anything(),
    );
  });

describe('best match (onboarding 2.4)', () => {
  const matched = {
    ...baseReq,
    has_open_placeholders: true,
    suggested_member_id: 'p2',
    suggested_reason: 'name' as const,
    suggested_name: 'Jordan Quick',
  };
  const roster = [
    member({ member_id: 'p1', display_name: 'Someone Else', claimable: true }),
    member({ member_id: 'p2', display_name: 'Jordan Quick', claimable: true }),
  ];

  it('the card says who they look like, and why', () => {
    mockUseRequests.mockReturnValue({ data: [matched], isLoading: false });
    render(<JoinRequestList />);
    expect(screen.getByText(/\(same name\)/)).toHaveTextContent('Looks like Jordan Quick (same name).');
  });

  it('in the pop-up the best match is first, says why, and connects to that spot', () => {
    mockUseRequests.mockReturnValue({ data: [matched], isLoading: false });
    mockUseRoster.mockReturnValue({ data: roster, isLoading: false, isError: false });
    render(<JoinRequestList />);
    openPicker();

    const best = screen.getByRole('button', { name: /Jordan Quick/ });
    const other = screen.getByRole('button', { name: /Someone Else/ });
    expect(best).toHaveTextContent('Best match: same name');
    expect(best.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    fireEvent.click(best);
    fireEvent.click(screen.getByRole('button', { name: 'Add to team' }));
    expect(mockMutate).toHaveBeenCalledWith(
      expect.objectContaining({ requestId: 'r1', action: 'replace', claimedMemberId: 'p2' }),
      expect.anything(),
    );
  });

  it('"No, add as new" warns it may make a duplicate of the match', () => {
    mockUseRequests.mockReturnValue({ data: [matched], isLoading: false });
    render(<JoinRequestList />);
    fireEvent.click(screen.getByRole('button', { name: 'No, add as new' }));
    expect(screen.getByText(/Jordan Quick will stay on the team as a separate player, so this may make a duplicate/)).toBeInTheDocument();
  });

  it('no match: no "Looks like", no Best match tag', () => {
    mockUseRequests.mockReturnValue({ data: [{ ...baseReq, has_open_placeholders: true, requester_name: 'Pat Other' }], isLoading: false });
    mockUseRoster.mockReturnValue({ data: roster, isLoading: false, isError: false });
    render(<JoinRequestList />);
    expect(screen.queryByText(/Looks like/)).toBeNull();
    openPicker();
    expect(screen.queryByText(/Best match/)).toBeNull();
  });
});
});
