/**
 * @fileoverview Which organization an invite from outside a team is for
 * (onboarding 2.5, Ed 2026-12-22: email invites from any screen). With no
 * team, send-invite names the organization in the email, and accepting puts
 * the player in that organization's Player Pool.
 *
 * The placeholder's own organization (members.organization_id, set when it
 * was created) wins; an older placeholder without one falls back to the
 * organization of a team it plays on. Kept apart from the function so it can
 * be tested against a real database.
 *
 * Folders starting with `_` are shared code, not deployed as functions.
 */

/** Minimal client shape (see _shared/inviteToken.ts for why it's typed here). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- two different supabase-js builds share this; see above
type Client = { from: (table: string) => any };

/** The organization an invite names. */
export interface InviteOrganization {
  id: string;
  name: string;
}

/**
 * The organization a placeholder belongs to, for an invite with no team.
 *
 * @param client - a client that can read members, team_players, teams,
 *   leagues and organizations (the service-role client in the edge function).
 * @param memberId - the placeholder being invited.
 * @returns the organization, or null when the placeholder has none.
 */
export async function findInviteOrganization(client: Client, memberId: string): Promise<InviteOrganization | null> {
  const { data: member } = await client
    .from("members")
    .select("organization:organizations!members_organization_id_fkey(id, organization_name)")
    .eq("id", memberId)
    .maybeSingle();
  const own = member?.organization;
  if (own?.id) return { id: own.id, name: own.organization_name };

  const { data: rows } = await client
    .from("team_players")
    .select("teams!inner(leagues!teams_league_id_fkey!inner(organizations!inner(id, organization_name)))")
    .eq("member_id", memberId)
    .limit(1);
  const viaTeam = rows?.[0]?.teams?.leagues?.organizations;
  return viaTeam?.id ? { id: viaTeam.id, name: viaTeam.organization_name } : null;
}
