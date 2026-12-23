/**
 * @fileoverview "Sign-ups" on the captain's team card (onboarding 3.1, Ed
 * 2026-12-22): one place for who's signed up, who was invited (and whether
 * that invite is about to run out, ran out or was declined), who still needs
 * an invite, and who asked to join through the team link. Every state is in
 * words (Ed is colorblind). Invite / Resend opens the usual invite window;
 * Review opens the team's Approve / Decline window.
 */
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { InvitePlayerModal } from '@/components/InvitePlayerModal';
import { useInviteStatuses } from '@/api/hooks';
import { useMembersByIds } from '@/api/hooks/useCurrentMember';
import { useTeamJoinRequests } from '@/api/hooks/useTeamJoinRequests';
import { groupTeamSignups, type SignupPerson } from '../teamSignupStatus';

interface TeamSignupStatusProps {
  teamId: string;
  teamName: string;
  /** Everyone on the roster (members.id). */
  playerIds: string[];
  /** Opens this team's Approve / Decline window. */
  onShowJoinRequests: (team: { id: string; name: string }) => void;
}

/** A labelled group; nothing when empty. */
function Group({ title, children, count }: { title: string; count: number; children: React.ReactNode }) {
  if (count === 0) return null;
  return (
    <div>
      <div className="text-xs font-medium text-muted-foreground">{title} ({count})</div>
      <ul className="divide-y">{children}</ul>
    </div>
  );
}

/** Who's in, invited, not invited yet, and asking to join, for one team. */
export function TeamSignupStatus({ teamId, teamName, playerIds, onShowJoinRequests }: TeamSignupStatusProps) {
  const { data: members = [] } = useMembersByIds(playerIds);
  const placeholderIds = members.filter((m) => !m.user_id).map((m) => m.id);
  const { getInviteStatus } = useInviteStatuses(placeholderIds);
  const { data: requests = [] } = useTeamJoinRequests();
  const [inviting, setInviting] = useState<SignupPerson | null>(null);

  const groups = groupTeamSignups(members, getInviteStatus, requests.filter((r) => r.team_id === teamId), new Date());
  const row = 'flex items-center justify-between gap-2 py-1 text-sm';

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium">
        Sign-ups: {groups.signedUp.length} of {members.length} signed up
      </p>

      <Group title="Asked to join" count={groups.askedToJoin.length}>
        {groups.askedToJoin.map((r) => (
          <li key={r.requestId} className={row}>
            <span>{r.name}</span>
            <Button size="sm" variant="outline" loadingText="none" onClick={() => onShowJoinRequests({ id: teamId, name: teamName })}>
              Review
            </Button>
          </li>
        ))}
      </Group>

      <Group title="Not invited yet" count={groups.notInvited.length}>
        {groups.notInvited.map((p) => (
          <li key={p.memberId} className={row}>
            <span>{p.name}</span>
            <Button size="sm" variant="outline" loadingText="none" onClick={() => setInviting(p)}>Invite</Button>
          </li>
        ))}
      </Group>

      <Group title="Invited" count={groups.invited.length}>
        {groups.invited.map((p) => (
          <li key={p.memberId} className={row}>
            <span>{p.name} <span className="text-muted-foreground">· {p.state}</span></span>
            <Button size="sm" variant="ghost" loadingText="none" onClick={() => setInviting(p)}>
              {p.state === 'Invited' ? 'Open' : 'Resend'}
            </Button>
          </li>
        ))}
      </Group>

      <Group title="Signed up" count={groups.signedUp.length}>
        {groups.signedUp.map((p) => <li key={p.memberId} className={row}>{p.name}</li>)}
      </Group>

      {inviting && (
        <InvitePlayerModal
          open
          onOpenChange={(open) => !open && setInviting(null)}
          playerId={inviting.memberId}
          playerName={inviting.name}
          playerEmail={inviting.email}
          teamId={teamId}
          teamName={teamName}
        />
      )}
    </div>
  );
}
