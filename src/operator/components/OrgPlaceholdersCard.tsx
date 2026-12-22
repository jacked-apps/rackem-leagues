/**
 * @fileoverview OrgPlaceholdersCard
 *
 * LO-facing list of every placeholder in the organization. The card is
 * collapsible — closed by default so it doesn't dominate the page. Each
 * placeholder row is individually expandable to reveal full detail
 * (team names, email, creator, dates) without cluttering the default
 * compact view.
 *
 * Design notes for readability on mobile:
 *   - Card stays compact when closed (title + summary chips)
 *   - Opening reveals the row list (each row stays compact itself)
 *   - Clicking a row expands it to show more info
 *   - Nothing auto-opens — LO chooses what to look at
 *
 * Data via get_org_placeholders_for_merge(orgId) — migration 20260422000016.
 * Phase E: merge picker lands in a follow-up commit.
 */

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/supabaseClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Users, AlertCircle } from 'lucide-react';
import { InfoButton } from '@/components/InfoButton';
import { toast } from '@/lib/toast';
import { useUser } from '@/context/useUser';
import { UnmergePlayerDialog } from '@/operator/components/UnmergePlayerDialog';
import { fetchOrgPlaceholders, type OrgPlaceholderRow } from './orgPlaceholders';
import { PlaceholderRow } from './PlaceholderRow';
import { ArchivedRow } from './ArchivedRow';

interface OrgPlaceholdersCardProps {
  organizationId: string;
}

export const OrgPlaceholdersCard: React.FC<OrgPlaceholdersCardProps> = ({
  organizationId,
}) => {
  const queryClient = useQueryClient();
  const { user } = useUser();
  const [showUnmerge, setShowUnmerge] = useState(false);

  // Active placeholders (archived excluded)
  const { data: placeholders = [], isLoading, error } = useQuery({
    queryKey: ['org-placeholders-for-merge', organizationId],
    queryFn: () => fetchOrgPlaceholders(organizationId, false),
    enabled: !!organizationId,
    staleTime: 1000 * 60,
  });

  // Archived placeholders — shown in a separate sub-section below.
  // Lazy: we fetch only when the main card is expanded to avoid an extra
  // query for LOs who never look at archived.
  const { data: archived = [] } = useQuery({
    queryKey: ['org-placeholders-archived', organizationId],
    queryFn: async () => {
      const all = await fetchOrgPlaceholders(organizationId, true);
      return all.filter((p) => p.is_archived);
    },
    enabled: !!organizationId,
    staleTime: 1000 * 60,
  });

  const runRpc = async (
    rpcName: 'archive_placeholder' | 'restore_placeholder',
    memberId: string,
  ) => {
    if (!user) throw new Error('Not authenticated');
    const { data: callerMember } = await supabase
      .from('members')
      .select('id')
      .eq('user_id', user.id)
      .maybeSingle();
    if (!callerMember) throw new Error('No member record for caller');
    const { data, error: rpcError } = await supabase.rpc(rpcName, {
      p_member_id: memberId,
      p_actor_member_id: callerMember.id,
      p_organization_id: organizationId,
    });
    if (rpcError) throw rpcError;
    const result = (data as { success: boolean; error_message: string | null }[])?.[0];
    if (!result?.success) {
      throw new Error(result?.error_message ?? `${rpcName} failed`);
    }
  };

  const restoreMutation = useMutation({
    mutationFn: (memberId: string) => runRpc('restore_placeholder', memberId),
    onSuccess: () => {
      toast.success('Restored');
      queryClient.invalidateQueries({ queryKey: ['org-placeholders-for-merge', organizationId] });
      queryClient.invalidateQueries({ queryKey: ['org-placeholders-archived', organizationId] });
    },
    onError: (err) => toast.error((err as Error).message || 'Restore failed'),
  });

  const totalCount = placeholders.length;
  const activeWithStatsCount = placeholders.filter((p) => p.has_stats).length;
  // "No stats on a team" = placeholder who hasn't played yet but IS
  // assigned to a team — a new addition, healthy state.
  const noStatsCount = placeholders.filter(
    (p) => !p.has_stats && p.teams.length > 0,
  ).length;
  // Unused = no team AND no stats. Data anomaly — every placeholder should
  // exist because someone is (or is about to be) playing. Unused ones
  // clutter player dropdowns and need LO cleanup. Sorted to top, red.
  const unusedCount = placeholders.filter(
    (p) => !p.has_stats && p.teams.length === 0,
  ).length;

  // Sort: Unused first (anomalies), then Has stats (priority action),
  // then the rest. RPC's server-side order stays as a tiebreaker.
  const sortedPlaceholders = useMemo(() => {
    const priority = (p: OrgPlaceholderRow): number => {
      if (!p.has_stats && p.teams.length === 0) return 0; // unused — top
      if (p.has_stats) return 1;                           // needs merge
      return 2;                                             // healthy
    };
    return [...placeholders].sort((a, b) => priority(a) - priority(b));
  }, [placeholders]);

  return (
    <Card className="rounded-none lg:rounded-xl">
      {/* Outer accordion: the whole section collapses. The card header stays
          visible with summary chips so the LO sees queue size at a glance
          even when closed — aligning with the "see the whole page without
          scrolling" goal. */}
      <Accordion type="single" collapsible>
        <AccordionItem value="placeholders" className="border-b-0">
          <AccordionTrigger className="p-4 lg:p-6 hover:no-underline">
            <CardHeader className="p-0 w-full">
              {/* Title is bigger than row names (row nicknames are text-lg;
                  title is text-xl) — hierarchy is legible at a glance. */}
              <CardTitle className="flex items-center gap-2 text-left text-xl">
                <Users className="h-5 w-5 text-info" />
                Placeholders
                {/* Inline help. onClick stop-propagates so the question-mark
                    doesn't toggle the parent accordion when the LO just
                    wants to read the popup. */}
                <span
                  onClick={(e) => e.stopPropagation()}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <InfoButton title="About placeholders" size="sm">
                    <p>
                      A placeholder represents a real player who hasn't
                      registered (or never wants to). They have stats,
                      handicaps, and team memberships just like registered
                      users — they just don't have an account.
                    </p>
                    <p className="mt-2 font-medium">From this section you can:</p>
                    <ul className="mt-1 list-disc list-inside space-y-1">
                      <li>
                        <strong>Attach</strong> — link a placeholder to a
                        registered user. Their teams and history move to the
                        user's account.
                      </li>
                      <li>
                        <strong>Remove</strong> — for unused placeholders
                        (no team, no stats), permanent delete. For everyone
                        else, archive.
                      </li>
                      <li>
                        <strong>Archive</strong> — soft-inactivate a
                        placeholder who left the league. Data is preserved,
                        they just stop showing up in active dropdowns.
                        Restore from the Archived section any time.
                      </li>
                      <li>
                        <strong>Unmerge</strong> — at the bottom of this
                        card, reverse a wrong attach. Look up the player,
                        review what was merged, confirm the specific reversal.
                      </li>
                    </ul>
                  </InfoButton>
                </span>
                {/* Summary when closed: total only — the overview number the
                    LO cares about at the section level. Breakdown lives
                    inside once they open the section. */}
                {!isLoading && totalCount > 0 && (
                  <span className="ml-auto inline-flex items-center rounded-full bg-info/10 px-2.5 py-0.5 text-sm font-medium text-info">
                    {totalCount} total
                  </span>
                )}
              </CardTitle>
            </CardHeader>
          </AccordionTrigger>

          <AccordionContent>
            <CardContent className="p-4 lg:p-6 pt-0">
              {/* Detailed breakdown visible only when expanded — the
                  numbers the LO uses to triage their queue. Unused comes
                  first in the chip row (and in solid red) because those
                  are the ones that shouldn't exist at all. */}
              {!isLoading && totalCount > 0 && (
                <div className="flex flex-wrap gap-2 pb-3 mb-3 border-b border-border">
                  {unusedCount > 0 && (
                    <span className="inline-flex items-center rounded-full bg-destructive px-2.5 py-0.5 text-xs font-semibold text-destructive-foreground">
                      {unusedCount} unused (no team)
                    </span>
                  )}
                  <span className="inline-flex items-center rounded-full bg-warning/10 px-2.5 py-0.5 text-xs font-medium text-warning">
                    {activeWithStatsCount} playing
                  </span>
                  <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
                    {noStatsCount} on team (no stats yet)
                  </span>
                </div>
              )}

              {isLoading ? (
                <p className="text-sm text-muted-foreground">Loading placeholders…</p>
              ) : error ? (
                <div className="flex items-start gap-2 text-sm text-destructive">
                  <AlertCircle className="h-4 w-4 mt-0.5" />
                  <span>Could not load placeholders. Refresh to retry.</span>
                </div>
              ) : placeholders.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No placeholder players in your organization.
                </p>
              ) : (
                // Inner accordion: one AccordionItem per row. Each row stays
                // compact until the LO clicks to expand it for full detail.
                <Accordion type="multiple" className="divide-y divide-border">
                  {sortedPlaceholders.map((p) => (
                    <PlaceholderRow
                      key={p.member_id}
                      placeholder={p}
                      organizationId={organizationId}
                    />
                  ))}
                </Accordion>
              )}

              {/* Archived sub-section — collapsed by default. Keeps
                  inactive placeholders queryable without adding them to
                  the top-level active list. Only renders if there's
                  something to show. */}
              {archived.length > 0 && (
                <div className="mt-6 pt-4 border-t border-border">
                  <Accordion type="single" collapsible>
                    <AccordionItem value="archived" className="border-b-0">
                      <AccordionTrigger className="py-2 hover:no-underline">
                        <div className="flex items-center gap-2 text-left">
                          <span className="text-base font-semibold text-foreground">
                            Archived
                          </span>
                          <span className="inline-flex items-center rounded-full bg-accent px-2 py-0.5 text-xs text-foreground">
                            {archived.length}
                          </span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <Accordion type="multiple" className="divide-y divide-border mt-1">
                          {archived.map((p) => (
                            <ArchivedRow
                              key={p.member_id}
                              placeholder={p}
                              onRestore={() => restoreMutation.mutate(p.member_id)}
                              isRestoring={
                                restoreMutation.isPending &&
                                restoreMutation.variables === p.member_id
                              }
                            />
                          ))}
                        </Accordion>
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                </div>
              )}
              {/* Unmerge entry point — quiet, lives at the very bottom so
                  it's there when needed but doesn't invite casual use.
                  The actual flow is a deliberate three-stage dialog
                  (player lookup → review with synopsis → confirm).
                  Only renders when there are placeholders to manage. */}
              {totalCount > 0 && (
                <div className="mt-6 pt-3 border-t border-border flex justify-end">
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-muted-foreground"
                    onClick={() => setShowUnmerge(true)}
                  >
                    Unmerge a player…
                  </Button>
                </div>
              )}
            </CardContent>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      {/* Unmerge dialog — only mounts when the LO triggers it. */}
      {showUnmerge && (
        <UnmergePlayerDialog
          open={showUnmerge}
          onOpenChange={setShowUnmerge}
          organizationId={organizationId}
        />
      )}
    </Card>
  );
};
