/**
 * @fileoverview "Put on a team" from the operator's Player Pool (onboarding
 * 2.6, Ed 2026-12-22): pick one of the organization's teams (upcoming or
 * active season, not a bye) and add the person to its roster. Each team says
 * how full it is in words ("6 of 8 players"), so a full team is visible
 * without blocking it (approving a join request has no limit either).
 */
import { useState } from 'react';
import { toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAddPoolMemberToTeam, useOrgTeamsForPlacement } from '@/api/hooks/usePlayerPool';

/** What each refusal means to the operator. */
const REFUSED: Record<string, string> = {
  already_on_team: 'They are already on that team.',
  not_open: "That team isn't playing this season (finished, a bye, or withdrawn).",
  not_in_pool: "They aren't in your Player Pool anymore.",
  not_staff: "You don't manage this organization.",
};

interface PutOnTeamDialogProps {
  organizationId: string;
  /** The person to place; null = closed. */
  member: { id: string; name: string } | null;
  onClose: () => void;
}

/** Pick a team and add a Player Pool member to it. */
export function PutOnTeamDialog({ organizationId, member, onClose }: PutOnTeamDialogProps) {
  const { data: teams, isLoading } = useOrgTeamsForPlacement(organizationId, !!member);
  const add = useAddPoolMemberToTeam();
  const [teamId, setTeamId] = useState('');
  const team = teams?.find((t) => t.team_id === teamId);

  const close = () => {
    setTeamId('');
    onClose();
  };

  const submit = () => {
    if (!member || !team) return;
    add.mutate(
      { teamId: team.team_id, memberId: member.id },
      {
        onSuccess: (r) => {
          if (!r.ok) {
            toast.error(REFUSED[r.reason] ?? 'Could not add them. Please try again.');
            return;
          }
          toast.success(`${member.name} is on ${team.team_name}.`);
          close();
        },
        onError: () => toast.error('Could not add them. Please try again.'),
      },
    );
  };

  return (
    <Dialog open={!!member} onOpenChange={(open) => !open && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Put {member?.name} on a team</DialogTitle>
          <DialogDescription>Teams in seasons that haven&apos;t finished.</DialogDescription>
        </DialogHeader>
        {isLoading && <p className="text-sm text-muted-foreground">Loading teams…</p>}
        {teams?.length === 0 && (
          <p className="text-sm text-muted-foreground">No teams yet. Make a season and its teams first.</p>
        )}
        {!!teams?.length && (
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="put-on-team">Team</Label>
              <Select value={teamId} onValueChange={setTeamId}>
                <SelectTrigger id="put-on-team"><SelectValue placeholder="Pick a team" /></SelectTrigger>
                <SelectContent>
                  {teams.map((t) => (
                    <SelectItem key={t.team_id} value={t.team_id}>
                      {t.team_name} · {t.league_name} ({t.player_count} of {t.roster_size} players)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button className="w-full" disabled={!team} isLoading={add.isPending} loadingText="Adding…" onClick={submit}>
              Add to {team?.team_name ?? 'team'}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
