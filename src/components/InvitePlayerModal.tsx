/**
 * @fileoverview Invite Player Modal
 *
 * Modal for inviting placeholder players to register and claim their profile.
 * Email-first approach: captains can enter the player's email which enables
 * various invite methods.
 *
 * Flow:
 * 1. Captain enters player's email (optional but recommended)
 * 2. Email is saved to PP record (enables multi-team capability)
 * 3. Captain chooses invite method:
 *    - Email invite: Sends branded email via Edge Function
 *    - In-app message: For users who already have accounts
 *    - Device handoff: In-person registration on captain's device
 *    - Share link: Copy link or show QR code
 *
 * Key behavior:
 * - If player already has an account (email in auth.users), email method MUST be used
 * - Email is always saved to PP record when entered (identity anchor)
 * - PP with email can be on multiple teams
 */
import { useState, useEffect } from 'react';
import { Check, Smartphone, AlertTriangle, ArrowLeft, Mail, Save, Pencil, RefreshCw, Key } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { DeviceHandoffForm, InviteSuccessView, ShareLinkSection } from './invite';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/supabaseClient';
import { logger } from '@/utils/logger';
import { EMAIL_INVITES_ENABLED } from '@/config/featureFlags';
// The app's environment (set at build time), for the staging warning.
import { isStaging } from '@/config/environment';
import { sendInviteEmail } from '@/api/mutations/sendInvite';
import { createInviteToken } from '@/api/mutations/createInviteToken';
import { toast } from '@/lib/toast';
import { useInviteStatuses, usePlayerTeamCount, useMemberId } from '@/api/hooks';
import { useUserProfile } from '@/api/hooks/useUserProfile';
import { queryKeys } from '@/api/queryKeys';

/** Modes for the modal */
type ModalMode = 'options' | 'handoff' | 'success';

interface InvitePlayerModalProps {
  /** Whether the modal is open */
  open: boolean;
  /** Callback when modal open state changes */
  onOpenChange: (open: boolean) => void;
  /** The player's member ID */
  playerId: string;
  /** The player's display name */
  playerName: string;
  /** The player's current email (if already set on PP record) */
  playerEmail?: string | null;
  /** Team ID for invite context */
  teamId?: string;
  /** Team name for email content */
  teamName?: string;
  /** Captain's name for email content */
  captainName?: string;
  /** Captain's member ID for tracking who sent the invite */
  captainMemberId?: string;
}

/**
 * InvitePlayerModal Component
 *
 * Email-first approach to inviting placeholder players.
 * Allows saving email to PP record and provides multiple invite methods.
 */
export function InvitePlayerModal({
  open,
  onOpenChange,
  playerId,
  playerName,
  playerEmail: initialEmail,
  teamId,
  teamName,
  captainName,
  captainMemberId,
}: InvitePlayerModalProps) {
  const queryClient = useQueryClient();

  // Fetch existing invite status for this player
  const { getInviteStatus, refetch: refetchInviteStatus } = useInviteStatuses([playerId]);
  const existingInvite = getInviteStatus(playerId);
  const hasExistingInvite = existingInvite !== null && existingInvite.status === 'pending';
  const hasExpiredInvite = existingInvite !== null && (existingInvite.status === 'expired' || existingInvite.isExpired);
  // The person who got the last invite said "This isn't me".
  const wasDeclined = existingInvite?.status === 'rejected';

  // Onboarding 2.5 (Ed 2026-12-22): email invites work from any screen. From
  // a team (teamId), it invites them to that team. From anywhere else, it
  // invites them to the placeholder's organization: they join its Player Pool
  // and keep their history. The sender is the captain when known, else me.
  const myMemberId = useMemberId();
  const { member: me } = useUserProfile();
  const inviterId = captainMemberId ?? myMemberId ?? undefined;
  const inviterName = captainName ?? (me ? `${me.first_name} ${me.last_name}`.trim() : undefined);
  const isOrganizationInvite = !teamId;


  // Modal mode state
  const [mode, setMode] = useState<ModalMode>('options');

  // Email state - pre-fill if already set on PP
  const [email, setEmail] = useState(initialEmail || '');
  const [emailSaved, setEmailSaved] = useState(!!initialEmail);
  const [isSavingEmail, setIsSavingEmail] = useState(false);
  // Track if user is editing a pre-existing email
  const [isEditingEmail, setIsEditingEmail] = useState(!initialEmail);

  // Options mode state
  const [isSendingInvite, setIsSendingInvite] = useState(false);
  const [isCreatingToken, setIsCreatingToken] = useState(false);

  // Handoff success state - stores email for success view
  const [handoffEmail, setHandoffEmail] = useState('');


  // The player's personal invite link: the same invite page the email opens
  // (without the email's one-tap sign-in). It needs a live invite, made by
  // Email or Invite Only. Before 2026-12-22 this was /register?claim=…, which
  // let anyone with the link take over the placeholder (no invite needed).
  const personalInviteLink =
    existingInvite?.status === 'pending' && !existingInvite.isExpired
      ? `${window.location.origin}/claim-player?${new URLSearchParams({ claim: playerId, token: existingInvite.token })}`
      : null;

  // Fetch team count for display (how many teams this PP is on)
  const { teamCount } = usePlayerTeamCount(playerId, open);

  // Reset email state when modal opens with new player
  useEffect(() => {
    if (open) {
      setEmail(initialEmail || '');
      setEmailSaved(!!initialEmail);
      setIsEditingEmail(!initialEmail); // Show input if no email, show display if email exists
    }
  }, [open, initialEmail]);

  /**
   * Reset all form state when modal closes or mode changes
   */
  const resetForm = () => {
    setHandoffEmail('');
  };

  /**
   * Handle modal close - reset to options mode
   */
  const handleClose = (newOpen: boolean) => {
    if (!newOpen) {
      // Reset everything when closing
      setMode('options');
      resetForm();
    }
    onOpenChange(newOpen);
  };

  /**
   * Save email to PP record
   * This enables multi-team capability and identity verification
   *
   * @param quiet - true when another action (Email, Invite Only) saves first:
   *   that action shows its own message, so "Email saved" would stack on it.
   * @returns whether the email was saved, so the caller can stop if not
   */
  const handleSaveEmail = async (quiet = false): Promise<boolean> => {
    if (!email.trim()) {
      toast.error('Please enter an email address');
      return false;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      toast.error('Please enter a valid email address');
      return false;
    }

    setIsSavingEmail(true);

    try {
      const { error: updateError } = await supabase
        .from('members')
        .update({ email: email.trim() })
        .eq('id', playerId);

      if (updateError) {
        logger.error('Failed to save email to PP', { error: updateError.message });
        toast.error('Failed to save email. Please try again.', { errorCode: 'INV-01', detail: updateError.message });
        return false;
      }

      setEmailSaved(true);
      if (!quiet) toast.success('Email saved');

      // Invalidate member queries so UI updates
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['member', playerId] });
      // Saving a placeholder's email makes its invite (database trigger), so
      // its personal link can show straight away.
      refetchInviteStatus();
      return true;
    } catch (err) {
      logger.error('Unexpected error saving email', { error: err });
      toast.error('An unexpected error occurred', { errorCode: 'INV-02', detail: err });
      return false;
    } finally {
      setIsSavingEmail(false);
    }
  };

  /**
   * Send email invite via Edge Function
   */
  const handleSendEmailInvite = async () => {
    if (!email.trim()) {
      toast.error('Please enter and save an email address first');
      return;
    }

    // Save email first if not already saved; stop if that failed (it says why).
    if (!emailSaved && !(await handleSaveEmail(true))) return;

    setIsSendingInvite(true);

    try {
      const outcome = await sendInviteEmail({
        memberId: playerId,
        email: email.trim(),
        teamId,
        invitedByMemberId: inviterId,
        teamName: teamId ? teamName || 'your team' : undefined,
        captainName: inviterName || (teamId ? 'Your captain' : 'Your league operator'),
        baseUrl: window.location.origin,
      });

      if (outcome === 'failed') {
        logger.error('Failed to send email invite', { memberId: playerId });
        toast.error('Failed to send invite email. Please try again.', { errorCode: 'INV-03', detail: outcome });
        return;
      }
      if (outcome === 'saved-not-sent') {
        // The link was saved but the email didn't go out: say so, keep the
        // screen open so the operator can share the link another way.
        logger.warn('Invite saved but email not sent', { memberId: playerId });
        toast.error("The invite was saved, but the email didn't go out. Share the invite link instead.", { errorCode: 'INV-04', detail: outcome });
        refetchInviteStatus();
        return;
      }

      const isResend = hasExistingInvite || hasExpiredInvite;
      toast.success(isResend ? `Invite resent to ${email}` : `Invite sent to ${email}`);
      logger.info('Email invite sent', { memberId: playerId, email: email.trim(), isResend });

      // Invalidate invite queries so status updates
      refetchInviteStatus();
      queryClient.invalidateQueries({ queryKey: queryKeys.invites.byMembers([playerId]) });

      // Close modal after successful send
      handleClose(false);

    } catch (err) {
      logger.error('Unexpected error sending email invite', { error: err });
      toast.error('An unexpected error occurred', { errorCode: 'INV-05', detail: err });
    } finally {
      setIsSendingInvite(false);
    }
  };

  /**
   * Create an invite token without sending an email
   * Useful when the operator wants to track the invite but will communicate
   * the link through other means (phone, in-person, etc.)
   */
  const handleCreateToken = async () => {
    if (!email.trim()) {
      toast.error('Please enter and save an email address first');
      return;
    }

    // Save email first if not already saved; stop if that failed (it says why).
    if (!emailSaved && !(await handleSaveEmail(true))) return;

    if (!inviterId) {
      toast.error('Still loading your profile. Try again in a moment.');
      return;
    }

    setIsCreatingToken(true);

    try {
      // A pending invite, no email (team optional: none = the organization).
      const created = await createInviteToken({
        memberId: playerId,
        email,
        teamId,
        invitedByMemberId: inviterId,
      });

      if ('error' in created) {
        const insertError = created.error;
        // Check if it's a duplicate - there might already be a pending invite
        if (insertError.code === '23505') {
          toast.error('An invite token already exists for this player');
        } else {
          logger.error('Failed to create invite token', { error: insertError.message });
          toast.error('Failed to create invite token. Please try again.', { errorCode: 'INV-06', detail: insertError.message });
        }
        return;
      }

      toast.success('Invite created. Share their link below.');
      logger.info('Invite token created (no email sent)', {
        memberId: playerId,
        email: email.trim(),
        token: created.token
      });

      // Invalidate invite queries so status updates
      refetchInviteStatus();
      queryClient.invalidateQueries({ queryKey: queryKeys.invites.byMembers([playerId]) });

      // Don't close modal - user may want to copy the link

    } catch (err) {
      logger.error('Unexpected error creating invite token', { error: err });
      toast.error('An unexpected error occurred', { errorCode: 'INV-07', detail: err });
    } finally {
      setIsCreatingToken(false);
    }
  };

  /**
   * Start device handoff flow - switch to handoff mode
   */
  const handleDeviceHandoff = () => {
    resetForm();
    // Pre-fill email if we have it
    setHandoffEmail(email || '');
    setMode('handoff');
  };

  /**
   * Go back to options from handoff mode
   */
  const handleBackToOptions = () => {
    resetForm();
    setMode('options');
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md max-h-[85vh] flex flex-col overflow-hidden">
        {/* ============ OPTIONS MODE ============ */}
        {mode === 'options' && (
          <>
            <DialogHeader>
              <DialogTitle>Invite Player</DialogTitle>
              <DialogDescription>
                Help <span className="font-medium text-foreground">{playerName}</span> create their account and claim their profile
              </DialogDescription>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto -mx-6 px-6" style={{ maxHeight: '55vh' }}>
              <div className="space-y-6 py-2">
              {/* Email Section - Top Priority */}
              <div className="space-y-3 p-4 bg-muted rounded-lg border">
                <Label htmlFor="invite-player-email" className="text-sm font-medium">Player's Email</Label>

                {/* Display mode - email already exists on PP */}
                {!isEditingEmail && emailSaved && email ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 p-2 bg-card rounded border">
                      <div className="flex items-center gap-2 min-w-0">
                        <Mail className="h-4 w-4 text-muted-foreground shrink-0" />
                        <span className="text-sm truncate">{email}</span>
                      </div>
                      {/* Only allow editing if there's no pending invite */}
                      {!hasExistingInvite && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setIsEditingEmail(true)}
                          className="shrink-0 h-7 px-2"
                        >
                          <Pencil className="h-3 w-3 mr-1" />
                          Edit
                        </Button>
                      )}
                    </div>
                    {/* Show different message based on invite status */}
                    {hasExistingInvite ? (
                      <div className="space-y-1">
                        <p className="text-xs text-warning flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          Email locked. League Operator must cancel invite to change email.
                        </p>
                        {teamCount > 1 && (
                          <p className="text-xs text-muted-foreground">
                            This player is on {teamCount} teams. Accepting the invite will link all teams to their account.
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-success flex items-center gap-1">
                        <Check className="h-3 w-3" />
                        Email on file - ready to send invite
                      </p>
                    )}
                  </div>
                ) : (
                  /* Edit mode - no email or user clicked edit */
                  <>
                    <p className="text-xs text-muted-foreground">
                      Enter the player's email to enable invite options and allow them to be on multiple teams.
                    </p>
                    <div className="flex gap-2">
                      <Input
                        id="invite-player-email"
                        type="email"
                        placeholder="player@example.com"
                        value={email}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                          setEmail(e.target.value);
                          setEmailSaved(false); // Mark as unsaved when changed
                        }}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant={emailSaved ? 'outline' : 'default'}
                        size="sm"
                        onClick={async () => {
                          await handleSaveEmail();
                          // After saving, switch back to display mode if we had an initial email
                          if (email.trim()) {
                            setIsEditingEmail(false);
                          }
                        }}
                        disabled={isSavingEmail || !email.trim() || emailSaved}
                        isLoading={isSavingEmail}
                        loadingText="Saving..."
                        className="shrink-0"
                      >
                        {emailSaved ? (
                          <>
                            <Check className="h-4 w-4 mr-1" />
                            Saved
                          </>
                        ) : (
                          <>
                            <Save className="h-4 w-4 mr-1" />
                            Save
                          </>
                        )}
                      </Button>
                    </div>
                  </>
                )}
              </div>

              {/* Option 1: Email Invite - For existing accounts or new users */}
              <div className="space-y-3">
                <div>
                  <Label className="text-sm font-medium">Email Invite</Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    Send an email or message to connect this profile to a registered or new player. This is the only method to connect existing accounts.
                  </p>
                </div>

                {/* Not from a team: say what the invite does instead. */}
                {isOrganizationInvite && (
                  <p className="text-xs text-muted-foreground">
                    Not sent from a team, so this invites them to your organization. They&apos;ll join its
                    Player Pool, and their history comes with them.
                  </p>
                )}

                {/* Last invite was declined: say so, so the sender checks the address */}
                {wasDeclined && existingInvite && (
                  <div className="p-3 rounded-lg border bg-destructive/10 border-destructive/40">
                    <div className="flex items-center gap-2 text-sm text-destructive">
                      <AlertTriangle className="h-4 w-4" />
                      <span>Invite declined</span>
                    </div>
                    <p className="text-xs mt-1">
                      The person at {existingInvite.email ?? 'that address'} said this invite isn't them. Check the
                      email address, or send it to a different one.
                    </p>
                  </div>
                )}

                {/* Show existing invite status if applicable */}
                {(hasExistingInvite || hasExpiredInvite) && existingInvite && (
                  <div className={`p-3 rounded-lg border ${hasExpiredInvite ? 'bg-warning/10 border-warning/40' : 'bg-success/10 border-success/40'}`}>
                    <div className="flex items-center gap-2 text-sm">
                      {hasExpiredInvite ? (
                        <AlertTriangle className="h-4 w-4 text-warning" />
                      ) : (
                        <Mail className="h-4 w-4 text-success" />
                      )}
                      <span className={hasExpiredInvite ? 'text-warning' : 'text-success'}>
                        {hasExpiredInvite
                          ? 'Previous invite has expired'
                          : `Invite sent ${new Date(existingInvite.createdAt).toLocaleDateString()}`}
                      </span>
                    </div>
                    {hasExistingInvite && (
                      <p className="text-xs text-success mt-1">
                        Expires {new Date(existingInvite.expiresAt || '').toLocaleDateString()}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex justify-between gap-2">
                  {/* Email send: staging only until Ed has tested real
                      delivery (see EMAIL_INVITES_ENABLED). */}
                  {EMAIL_INVITES_ENABLED && (
                    <Button
                      type="button"
                      variant="default"
                      className="gap-1 px-3"
                      onClick={handleSendEmailInvite}
                      disabled={!email.trim() || isSendingInvite || !inviterId}
                      isLoading={isSendingInvite}
                      loadingText="..."
                    >
                      {/* Not saved yet: this button saves the address too, so say so
                          (Ed 2026-12-22). */}
                      {!emailSaved ? (
                        <>
                          <Mail className="h-4 w-4" />
                          Save &amp; Email
                        </>
                      ) : hasExistingInvite || hasExpiredInvite ? (
                        <>
                          <RefreshCw className="h-4 w-4" />
                          <span className="hidden sm:inline">Resend</span> Email
                        </>
                      ) : (
                        <>
                          <Mail className="h-4 w-4" />
                          Email
                        </>
                      )}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    className="gap-1 px-3"
                    onClick={handleCreateToken}
                    disabled={!email.trim() || isCreatingToken || !inviterId || hasExistingInvite}
                    isLoading={isCreatingToken}
                    loadingText="..."
                    title={hasExistingInvite ? 'Invite already sent' : 'Create invite without sending notification'}
                  >
                    <Key className="h-4 w-4" />
                    {hasExistingInvite ? 'Invited' : 'Invite Only'}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  "Invite Only" creates the invite without sending a notification. Share the link below manually.
                </p>

                {!email.trim() && (
                  <p className="text-xs text-warning">Enter and save an email above to enable these options.</p>
                )}
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">or for new players</span>
                </div>
              </div>

              {/* Option 2: In-Person Device Handoff */}
              <div className="space-y-3">
                <Label className="text-sm font-medium">In-Person Registration</Label>
                <p className="text-xs text-muted-foreground">
                  Hand your device to the player so they can register right now.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start gap-3"
                  onClick={handleDeviceHandoff}
                >
                  <Smartphone className="h-4 w-4" />
                  <span>Start Device Handoff</span>
                </Button>
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">or share link</span>
                </div>
              </div>

              {/* Option 3 & 4: Share Link & QR Code */}
              {personalInviteLink ? (
                <ShareLinkSection
                  registrationLink={personalInviteLink}
                  isStaging={isStaging}
                  qr={{ kind: 'player', name: playerName, caption: `${playerName} scans this to claim their spot.` }}
                />
              ) : (
                <p className="text-xs text-muted-foreground">
                  Save their email first. Their personal link and QR code then show
                  here.
                </p>
              )}
              </div>
            </div>
          </>
        )}

        {/* ============ HANDOFF MODE ============ */}
        {mode === 'handoff' && (
          <>
            <DialogHeader>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleBackToOptions}
                  className="p-1 hover:bg-muted rounded-md transition-colors"
                  aria-label="Go back"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <DialogTitle>Device Handoff</DialogTitle>
              </div>
              <DialogDescription>
                Hand your device to <span className="font-medium text-foreground">{playerName}</span> to complete registration
              </DialogDescription>
            </DialogHeader>

            <DeviceHandoffForm
              playerId={playerId}
              playerName={playerName}
              initialEmail={email}
              onSuccess={(successEmail) => {
                setHandoffEmail(successEmail);
                setMode('success');
              }}
              onBack={handleBackToOptions}
            />
          </>
        )}

        {/* ============ SUCCESS MODE ============ */}
        {mode === 'success' && (
          <>
            <DialogHeader>
              <DialogTitle>Account Created!</DialogTitle>
            </DialogHeader>

            <InviteSuccessView
              playerName={playerName}
              email={handoffEmail}
              onClose={() => handleClose(false)}
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
