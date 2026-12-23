/**
 * @fileoverview The LO's Player Pool screen (U5): `/player-pool/:orgId`.
 * Everyone who asked to play plus everyone who has ever played for the
 * organization, each with a label in words. Sort by last played or name,
 * search by name, and "Show hidden" to find past players and bring them back.
 *
 * Reached from the Player Pool card on Organization Settings.
 *
 * An "Invite players" card on top (Ed 2026-12-22) holds the pool's link,
 * message and QR code, so the LO doesn't have to go back to Settings to grow
 * the pool. Open when the pool is empty, folded once it has people.
 */

import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { SectionCard } from '@/components/SectionCard';
import { useOrganization } from '@/api/hooks/useOrganizations';
import { PoolInviteShare } from './PoolInviteShare';
import { PutOnTeamDialog } from './PutOnTeamDialog';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useOrganizationPlayerPool, usePlayerPoolMembers } from '@/api/hooks/usePlayerPool';
import { PoolMemberRow } from './PoolMemberRow';
import { hiddenCount, viewPoolMembers, type PoolSort } from './poolView';

/** LO's list of everyone in the organization's Player Pool. */
export default function PlayerPoolPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const { data: pool, isLoading: poolLoading, isError: poolError } = useOrganizationPlayerPool(orgId);
  const { data: members, isLoading: membersLoading, isError: membersError } = usePlayerPoolMembers(pool?.poolId);
  const { organization } = useOrganization(orgId);
  // The members query waits for the pool, so loading/errors of both count.
  const isLoading = poolLoading || membersLoading;
  const isError = poolError || membersError;
  // null = this person doesn't manage this organization (or it has no pool).
  const notStaff = !poolLoading && !poolError && pool === null;
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<PoolSort>('last_played');
  const [showHidden, setShowHidden] = useState(false);
  const [placing, setPlacing] = useState<{ id: string; name: string } | null>(null);

  const rows = members ? viewPoolMembers(members, { search, sort, showHidden }) : [];

  return (
    <div className="mx-auto max-w-3xl space-y-3 p-4">
      <PageHeader title="Player Pool" backTo={`/operator-settings/${orgId}`} />
      {pool && organization && members && (
        <SectionCard
          title="Invite players"
          subtitle="Text, DM or email your link, or let them scan the code."
          collapsible
          defaultOpen={members.length === 0}
        >
          <PoolInviteShare organizationName={organization.organization_name} joinToken={pool.joinToken} />
        </SectionCard>
      )}
      <Card>
        <CardContent className="space-y-3 pt-4">
          <div className="space-y-1">
            <Label htmlFor="pool-search">Find a player</Label>
            <Input id="pool-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or nickname" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Select value={sort} onValueChange={(v) => setSort(v as PoolSort)}>
              <SelectTrigger className="w-48" aria-label="Sort by"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="last_played">Most recent first</SelectItem>
                <SelectItem value="name">Last name A–Z</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex items-center gap-2">
              <Switch id="pool-show-hidden" checked={showHidden} onCheckedChange={setShowHidden} />
              <Label htmlFor="pool-show-hidden">Show hidden ({members ? hiddenCount(members) : 0})</Label>
            </div>
          </div>
          {isLoading && <p className="text-sm text-muted-foreground">Loading...</p>}
          {isError && <p className="text-sm text-destructive">Could not load the Player Pool. Please refresh.</p>}
          {notStaff && <p className="text-sm text-muted-foreground">You don't manage this organization's Player Pool.</p>}
          {members && rows.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {search ? 'No one by that name.' : 'No one yet. Share your link from Invite players above.'}
            </p>
          )}
          <ul>
            {rows.map((m) => <PoolMemberRow key={m.member_id} poolId={pool!.poolId} member={m} onPutOnTeam={setPlacing} />)}
          </ul>
        </CardContent>
      </Card>
      {orgId && <PutOnTeamDialog organizationId={orgId} member={placing} onClose={() => setPlacing(null)} />}
    </div>
  );
}
