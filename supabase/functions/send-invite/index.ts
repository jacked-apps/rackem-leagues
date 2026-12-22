/**
 * @fileoverview Send Invite Edge Function
 *
 * Creates (or reuses) an invite_token for a placeholder player and
 * best-effort delivers an email. The invariant is that any placeholder
 * with an email MUST have a corresponding pending invite_token — this
 * function enforces that half of the contract.
 *
 * Email delivery is secondary. It goes through the app's MXroute mailbox
 * (`_shared/sendMail.ts`, SMTP secrets set per environment, see
 * docs/ops/mxroute-app-email.md). If the secrets aren't set or the send
 * fails, the token is still persisted and the response returns
 * `success: true` with `email_sent: false`. Callers can decide whether to
 * surface the delivery failure — the important thing is the DB state is correct.
 *
 * Only a signed-in user may call it. verify_jwt is off (config.toml, for the
 * CORS preflight), so the function checks the caller's token itself. Without
 * that, anyone on the internet could send mail from our domain, and MXroute
 * suspends a mailbox that goes over 400 emails an hour.
 *
 * The email's button opens /claim-player and signs the player in with one
 * tap (onboarding overhaul 2.1, Ed 2026-12-22): a Supabase one-time sign-in
 * key from auth.admin.generateLink rides in the link (_shared/inviteLink.ts).
 * generateLink creates the account for a new email. The wording (join vs
 * claim) depends on whether they've signed in before.
 * If generateLink fails, the link still opens the claim page, which then
 * emails a fresh sign-in. baseUrl must be one of our sites, because the
 * link carries a sign-in key.
 *
 * Request body:
 *   - memberId, email, teamId, invitedByMemberId, teamName, captainName, baseUrl
 *   - oneTap (optional): true to put a one-time sign-in in the button
 *
 * Response:
 *   - { success: true, token_created: bool, email_sent: bool, inviteType: 'claim'|'register', one_tap: bool }
 *   - Only returns a non-2xx status if token creation itself fails.
 */

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { sendMail } from "../_shared/sendMail.ts";
import { escapeHtml } from "../_shared/mailConfig.ts";
import { buildInviteLink, isAllowedBaseUrl, signInFromGeneratedLink } from "../_shared/inviteLink.ts";
import { corsHeaders } from "../_shared/cors.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

/**
 * Wrap a promise with a timeout. Resolves to null on timeout/error so
 * callers can treat "couldn't do it" as a soft failure without try/catch
 * at every call site. Local-dev hangs (Resend without a valid key, slow
 * auth admin API) stop blocking the function past this cap.
 */
async function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
  try {
    return await Promise.race([
      p,
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(new Error("timeout")), ms)
      ),
    ]);
  } catch {
    return null;
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { memberId, email, teamId, invitedByMemberId, teamName, captainName, baseUrl, oneTap } =
      await req.json();

    // Validate inputs — these are required to even attempt token creation.
    if (!memberId || !email || !teamId || !invitedByMemberId || !baseUrl) {
      return new Response(
        JSON.stringify({
          error: "Missing required fields",
          required: ["memberId", "email", "teamId", "invitedByMemberId", "baseUrl"],
        }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // The link will carry a sign-in key: only ever point it at our own sites.
    if (!isAllowedBaseUrl(baseUrl)) {
      return new Response(
        JSON.stringify({ error: "Invites can only link to Rack'em Leagues sites" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return new Response(
        JSON.stringify({ error: "Supabase credentials not configured" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // Signed-in callers only (see the file header). The app sends the user's
    // session token; the public anon key is not a user and is refused.
    const jwt = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
    const { data: caller } = await supabaseAdmin.auth.getUser(jwt);
    if (!caller?.user) {
      return new Response(
        JSON.stringify({ error: "Sign in to send invites" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const emailLower = email.toLowerCase();

    // =====================================================================
    // Step 1: ENSURE the invite_token exists. This is the contract — if we
    // can't do this, we return an error. Everything after is best-effort.
    // =====================================================================
    let token: string;

    const { data: existingInvite } = await supabaseAdmin
      .from("invite_tokens")
      .select("token")
      .eq("member_id", memberId)
      .eq("email", emailLower)
      .eq("status", "pending")
      .maybeSingle();

    if (existingInvite?.token) {
      token = existingInvite.token;
      console.log("Reusing existing invite token for member:", memberId);
    } else {
      const { data: newInvite, error: insertError } = await supabaseAdmin
        .from("invite_tokens")
        .insert({
          member_id: memberId,
          email: emailLower,
          team_id: teamId,
          invited_by_member_id: invitedByMemberId,
          status: "pending",
        })
        .select("token")
        .single();

      if (insertError || !newInvite) {
        console.error("Error creating invite token:", insertError);
        return new Response(
          JSON.stringify({
            error: "Failed to create invite token",
            details: insertError?.message ?? "unknown",
          }),
          { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      token = newInvite.token;
      console.log("Created new invite token for member:", memberId);
    }

    // =====================================================================
    // Step 2: best-effort one-tap sign-in for the email's button. generateLink
    // creates the account if the email is new ('signup') or signs in the
    // existing one ('magiclink'); we only take its one-time key, never send
    // Supabase's own email. 5-second cap so a slow auth service can't hang
    // the function; without a key the link still works (the claim page
    // emails a fresh sign-in).
    // =====================================================================
    // Only when the app asks (oneTap; gated off in production until checked
    // on staging, see src/config/featureFlags.ts ONE_TAP_INVITES_ENABLED).
    const generated = oneTap === true
      ? await withTimeout(
          supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email: emailLower }),
          5000
        )
      : null;
    const signIn = signInFromGeneratedLink(generated?.data?.properties);
    if (!signIn && oneTap === true) console.warn("No one-tap sign-in for invite:", generated?.error?.message ?? "timeout");
    // Wording only: someone who has signed in before gets "claim" copy. (An
    // invite re-sent to a person who never signed in is still "join".)
    const isExistingUser = !!generated?.data?.user?.last_sign_in_at;
    const actionLink = buildInviteLink(baseUrl, memberId, token, signIn);

    // =====================================================================
    // Step 3: best-effort email delivery through MXroute. If the SMTP
    // secrets aren't set or the send fails, we return success for the token
    // part and a clear email_sent=false flag for the caller.
    // =====================================================================
    const emailSubject = isExistingUser
      ? `Claim your player history on ${teamName || "Rack'em Leagues"}`
      : `You've been invited to ${teamName || "Rack'em Leagues"}`;

    const emailHtml = buildEmailHtml({
      isExistingUser,
      actionLink,
      captainName,
      teamName,
    });

    const sendResult = await sendMail({ to: email, subject: emailSubject, html: emailHtml });
    const emailSent = sendResult.sent;
    if (!sendResult.sent) {
      console.warn("Invite email not sent (token is saved, UI can surface this):", sendResult.error);
    }

    return new Response(
      JSON.stringify({
        success: true,
        token_created: true,
        email_sent: emailSent,
        inviteType: isExistingUser ? "claim" : "register",
        one_tap: signIn !== null,
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
});

interface EmailTemplateParams {
  isExistingUser: boolean;
  actionLink: string;
  captainName?: string | null;
  teamName?: string | null;
}

/**
 * Build the HTML email body. Separated for readability — the two flows
 * (existing-user claim, new-user register) differ only in copy.
 */
function buildEmailHtml({
  isExistingUser,
  actionLink,
  captainName,
  teamName,
}: EmailTemplateParams): string {
  // User-typed names go into HTML sent from our domain: escape them first.
  captainName = captainName ? escapeHtml(captainName) : captainName;
  teamName = teamName ? escapeHtml(teamName) : teamName;
  const title = isExistingUser ? "Claim Your Player History" : "Join Your Team";
  const headline = isExistingUser
    ? `${captainName ? `<strong>${captainName}</strong> has` : "Your team captain has"}
       linked you to <strong>${teamName || "their team"}</strong> on Rack'em Leagues.`
    : `${captainName ? `<strong>${captainName}</strong> has` : "Your team captain has"}
       invited you to <strong>${teamName || "their team"}</strong> on Rack'em Leagues.`;
  const subText = isExistingUser
    ? "We noticed you already have an account! Click the button below to claim your player history and join the team:"
    : "Click below to create your account and join the team:";
  const buttonText = isExistingUser ? "Claim Player History" : "Join the Team";

  return `<!DOCTYPE html>
<html>
  <head><meta charset="utf-8"><title>${title}</title></head>
  <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="text-align: center; margin-bottom: 30px;">
      <h1 style="color: #1a1a1a;">${title}</h1>
    </div>
    <p style="font-size: 16px;">${headline}</p>
    <p style="font-size: 16px;">${subText}</p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="${actionLink}"
         style="display: inline-block; background-color: #2563eb; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
        ${buttonText}
      </a>
    </div>
    <p style="font-size: 14px; color: #666;">Or copy and paste this link into your browser:</p>
    <p style="font-size: 14px; color: #2563eb; word-break: break-all;">${actionLink}</p>
    <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
    <p style="font-size: 12px; color: #999; text-align: center;">
      This invite was sent via Rack'em Leagues. If you didn't expect this email, you can safely ignore it.
      <br>This invite expires in 7 days.
    </p>
  </body>
</html>`;
}
