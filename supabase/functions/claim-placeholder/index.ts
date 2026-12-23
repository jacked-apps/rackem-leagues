/**
 * @fileoverview Claim Placeholder Edge Function
 *
 * Phase 5: Handles merging a placeholder player into an existing registered user.
 * This is called when an already-registered user clicks an invite link.
 *
 * Two scenarios:
 *   1. User clicks link and is NOT logged in -> redirect to login, then call this
 *   2. User clicks link and IS logged in -> call this directly
 *
 * Request body:
 *   - placeholderMemberId: UUID of the placeholder player to claim
 *   - token: The invite token from the email link (for validation)
 *
 * Authorization:
 *   - Requires Bearer token (user must be authenticated)
 *   - The authenticated user's member record will receive the PP's history
 *
 * Security:
 *   - Validates the token exists and is pending (not claimed/expired/cancelled)
 *   - CRITICAL: Verifies the authenticated user's email matches the invite's email
 *     This prevents stolen links from being used by unauthorized users
 *   - Token can only be used once (marked as claimed after merge)
 *
 * Behavior:
 *   - Validates the token matches the placeholder
 *   - Verifies email match between auth user and invite
 *   - Finds the authenticated user's member record
 *   - Calls merge_placeholder_into_member() to transfer all data
 *   - Returns success with merge stats
 *
 * Usage:
 *   POST /functions/v1/claim-placeholder
 *   Authorization: Bearer {user_jwt}
 *   {
 *     "placeholderMemberId": "pp-uuid-here",
 *     "token": "invite-token-uuid"
 *   }
 */

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

// CORS headers for browser requests
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Check Supabase credentials
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return new Response(
        JSON.stringify({ error: "Supabase credentials not configured" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Get the authorization header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Missing or invalid authorization header" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const userJwt = authHeader.replace("Bearer ", "");

    // Create admin client for database operations
    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Verify the user's JWT and get their user_id
    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(userJwt);

    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired authentication token" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Parse request body
    const { placeholderMemberId, token } = await req.json();

    // Validate required fields
    if (!placeholderMemberId) {
      return new Response(
        JSON.stringify({ error: "Missing required field: placeholderMemberId" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }
    if (!token) {
      return new Response(
        JSON.stringify({ error: "Missing required field: token" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Validate the token (include email for security verification)
    const { data: tokenData, error: tokenError } = await supabaseAdmin
      .from("invite_tokens")
      // team_id: the org fallback below and the no-team Player Pool step read it.
      .select("id, member_id, email, status, expires_at, team_id")
      .eq("token", token)
      .single();

    if (tokenError || !tokenData) {
      return new Response(
        JSON.stringify({ error: "Invalid invite token" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // SECURITY: Verify the authenticated user's email matches the invite email
    // This prevents someone from stealing a link and claiming another user's PP
    const userEmail = user.email?.toLowerCase();
    const inviteEmail = tokenData.email?.toLowerCase();

    if (!userEmail || !inviteEmail || userEmail !== inviteEmail) {
      console.warn(`Email mismatch: invite sent to ${inviteEmail}, claimed by ${userEmail}`);
      return new Response(
        JSON.stringify({
          error: "Email mismatch",
          details: "This invite was sent to a different email address. Please log in with the correct account."
        }),
        { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Check token status
    if (tokenData.status === "claimed") {
      return new Response(
        JSON.stringify({ error: "This invite has already been claimed" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    if (tokenData.status === "expired" || new Date(tokenData.expires_at) < new Date()) {
      return new Response(
        JSON.stringify({ error: "This invite has expired" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    if (tokenData.status === "cancelled") {
      return new Response(
        JSON.stringify({ error: "This invite has been cancelled" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Verify token matches the placeholder
    if (tokenData.member_id !== placeholderMemberId) {
      return new Response(
        JSON.stringify({ error: "Token does not match the specified placeholder" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Find the authenticated user's member record
    const { data: userMember, error: memberError } = await supabaseAdmin
      .from("members")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (memberError || !userMember) {
      return new Response(
        JSON.stringify({
          error: "No member record found for authenticated user",
          details: "You need to complete registration before claiming a placeholder"
        }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Resolve the invite's organization_id for merge_v2's authz parameter.
    // Priority:
    //   1. Placeholder's members.organization_id (populated by the trigger for
    //      all new placeholders — handles auto-invites without team_id).
    //   2. Fallback: invite.team_id -> teams -> seasons -> leagues. Covers
    //      legacy invites that predate the org column.
    // Sourcing server-side means a caller cannot spoof a different org — the
    // invite itself pins which org the merge belongs to.
    let organizationId: string | null = null;

    const { data: placeholderRow } = await supabaseAdmin
      .from("members")
      .select("organization_id")
      .eq("id", placeholderMemberId)
      .maybeSingle();
    organizationId = placeholderRow?.organization_id ?? null;

    if (!organizationId && tokenData.team_id) {
      const { data: teamRow } = await supabaseAdmin
        .from("teams")
        .select("seasons!inner(leagues!inner(organization_id))")
        .eq("id", tokenData.team_id)
        .single();
      // The client here is untyped, so describe the embedded shape we selected.
      type TeamOrgRow = { seasons?: { leagues?: { organization_id?: string | null } | null } | null };
      organizationId = (teamRow as TeamOrgRow | null)?.seasons?.leagues?.organization_id ?? null;
    }

    if (!organizationId) {
      console.error("Failed to resolve organization_id for invite", {
        placeholderMemberId,
        team_id: tokenData.team_id,
      });
      return new Response(
        JSON.stringify({
          error: "Could not resolve invite organization",
          details: "Placeholder has no org and the invite has no team. Ask your league operator.",
        }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Call the snapshot-capturing v2 merge. actor_member_id is the caller (the
    // invited user self-claiming); actor_role is 'invite_accept'. organization_id
    // comes from the invite, not from client input, so the authz check inside
    // the RPC re-verifies the placeholder belongs to that org via its team chain.
    const { data: mergeResult, error: mergeError } = await supabaseAdmin
      .rpc("merge_placeholder_into_member_v2", {
        p_placeholder_member_id: placeholderMemberId,
        p_target_member_id: userMember.id,
        p_actor_member_id: userMember.id,
        p_actor_role: "invite_accept",
        p_organization_id: organizationId,
      });

    if (mergeError) {
      console.error("Merge error:", mergeError);
      return new Response(
        JSON.stringify({ error: "Failed to merge placeholder", details: mergeError.message }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Check merge result
    const result = mergeResult?.[0];
    if (!result?.success) {
      return new Response(
        JSON.stringify({ error: "Merge failed", details: result?.error_message }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Onboarding 2.5: an invite sent from outside a team is to the
    // organization, so the player joins its Player Pool (the operator places
    // them on a team later). Best effort: the merge already succeeded, and a
    // missed pool row can be fixed by the player joining from Invite a Friend.
    if (!tokenData.team_id) {
      const { error: poolError } = await supabaseAdmin.rpc("add_invited_member_to_org_pool", {
        p_member_id: userMember.id,
        p_organization_id: organizationId,
      });
      if (poolError) console.warn("Could not add the player to the Player Pool:", poolError.message);
    }

    // Build a stats breakdown for the UI by reading the archive's transferred_rows.
    // Shape is preserved (teamsJoined / gamesTransferred / lineupsTransferred) so
    // the existing ClaimPlayer.tsx display keeps working during the Phase D rollout.
    const { data: archive } = await supabaseAdmin
      .from("archived_placeholders")
      .select("transferred_rows")
      .eq("id", result.archive_id)
      .single();

    // transferred_rows is JSONB: one { t: table, op: action } entry per moved row.
    type TransferredRow = { t?: string; op?: string } | null;
    const rows: TransferredRow[] = Array.isArray(archive?.transferred_rows) ? archive.transferred_rows : [];
    const teamsJoined = rows.filter((r) => r?.t === "team_players" && r?.op === "inserted_for_target").length;
    const lineupsTransferred = rows.filter((r) => r?.t === "match_lineups" && r?.op === "rewritten").length;
    const gamesTransferred = rows.filter((r) => r?.t === "match_games" && r?.op === "rewritten").length;

    return new Response(
      JSON.stringify({
        success: true,
        message: "Placeholder successfully merged into your account!",
        archive_id: result.archive_id,
        stats: {
          teamsJoined,
          gamesTransferred,
          lineupsTransferred,
        },
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );

  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
});
