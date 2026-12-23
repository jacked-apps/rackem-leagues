/**
 * @fileoverview The invite email send-invite sends: subject and HTML body.
 * Kept apart from the function so the wording can be tested.
 *
 * Two kinds (onboarding 2.5, Ed 2026-12-22):
 *  - **Team** (sent from a team): "(captain) invited you to (team)". The
 *    link joins them to the team, keeping their history.
 *  - **Organization** (sent from anywhere else): "(inviter) invited you to
 *    play with (organization)". The link keeps their history and puts them
 *    in the organization's Player Pool, so the operator can place them.
 * Each has a "claim" version for someone who already has an account.
 *
 * Folders starting with `_` are shared code, not deployed as functions.
 */
import { escapeHtml } from "./mailConfig.ts";

/** What the email needs to say. */
export interface InviteEmailParams {
  /** They have signed in before: "claim your history" wording. */
  isExistingUser: boolean;
  /** The button's link. */
  actionLink: string;
  /** Who sent it (the captain, or the operator for an organization invite). */
  inviterName?: string | null;
  /** Set for a team invite; null/absent for an organization invite. */
  teamName?: string | null;
  /** The organization, for an invite with no team. */
  organizationName?: string | null;
}

/**
 * Build the invite email.
 *
 * @returns the subject line and the HTML body (names escaped).
 */
export function buildInviteEmail(p: InviteEmailParams): { subject: string; html: string } {
  const team = p.teamName ? escapeHtml(p.teamName) : null;
  const org = p.organizationName ? escapeHtml(p.organizationName) : null;
  const inviter = p.inviterName ? `<strong>${escapeHtml(p.inviterName)}</strong>` : null;

  if (!team && org) {
    // Organization invite: no team yet; they land in the Player Pool.
    const plainOrg = p.organizationName as string;
    return {
      subject: p.isExistingUser
        ? `Claim your player history with ${plainOrg}`
        : `You're invited to play pool with ${plainOrg}`,
      html: layout({
        title: p.isExistingUser ? "Claim Your Player History" : "You're Invited",
        headline: `${inviter ?? "Your league operator"} invited you to play with <strong>${org}</strong> on Rack'em Leagues.`,
        subText: p.isExistingUser
          ? `You already have an account. Tap below to claim your player history and join ${org}'s Player Pool:`
          : `Tap below to make your account. You'll be in ${org}'s Player Pool, so they can put you on a team:`,
        buttonText: p.isExistingUser ? "Claim Player History" : `Join ${org}`,
        actionLink: p.actionLink,
      }),
    };
  }

  // Team invite (unchanged wording).
  const captain = inviter ?? "Your team captain";
  return {
    subject: p.isExistingUser
      ? `Claim your player history on ${p.teamName || "Rack'em Leagues"}`
      : `You've been invited to ${p.teamName || "Rack'em Leagues"}`,
    html: layout({
      title: p.isExistingUser ? "Claim Your Player History" : "Join Your Team",
      headline: p.isExistingUser
        ? `${captain} has linked you to <strong>${team || "their team"}</strong> on Rack'em Leagues.`
        : `${captain} has invited you to <strong>${team || "their team"}</strong> on Rack'em Leagues.`,
      subText: p.isExistingUser
        ? "We noticed you already have an account! Click the button below to claim your player history and join the team:"
        : "Click below to create your account and join the team:",
      buttonText: p.isExistingUser ? "Claim Player History" : "Join the Team",
      actionLink: p.actionLink,
    }),
  };
}

/** The shared email frame. All arguments are already HTML-safe. */
function layout(x: { title: string; headline: string; subText: string; buttonText: string; actionLink: string }): string {
  return `<!DOCTYPE html>
<html>
  <head><meta charset="utf-8"><title>${x.title}</title></head>
  <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="text-align: center; margin-bottom: 30px;">
      <h1 style="color: #1a1a1a;">${x.title}</h1>
    </div>
    <p style="font-size: 16px;">${x.headline}</p>
    <p style="font-size: 16px;">${x.subText}</p>
    <div style="text-align: center; margin: 30px 0;">
      <a href="${x.actionLink}"
         style="display: inline-block; background-color: #2563eb; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
        ${x.buttonText}
      </a>
    </div>
    <p style="font-size: 14px; color: #666;">Or copy and paste this link into your browser:</p>
    <p style="font-size: 14px; color: #2563eb; word-break: break-all;">${x.actionLink}</p>
    <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
    <p style="font-size: 12px; color: #999; text-align: center;">
      This invite was sent via Rack'em Leagues. If you didn't expect this email, you can safely ignore it.
      <br>This invite expires in 7 days.
    </p>
  </body>
</html>`;
}
