/**
 * @fileoverview "+ Placeholder" (Ed 2026-12-28/29): placeholders are the
 * fallback for players who won't register, so this button is the quieter
 * one and explains first why registering is better. Continue opens the
 * existing placeholder form.
 */
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { CreatePlaceholderModal } from '@/components/CreatePlaceholderModal';
import type { PartialMember } from '@/types/member';

interface NewPlaceholderButtonProps {
  /** Called with the new placeholder. */
  onCreated: (player: PartialMember) => void;
  teamId?: string;
  teamName?: string;
  captainName?: string;
}

/** The note, then the placeholder form. */
export function NewPlaceholderButton({ onCreated, teamId, teamName, captainName }: NewPlaceholderButtonProps) {
  const [step, setStep] = useState<'closed' | 'note' | 'form'>('closed');
  return (
    <>
      <Button variant="outline" loadingText="none" onClick={() => setStep('note')}>+ Placeholder</Button>
      <AlertDialog open={step === 'note'} onOpenChange={(o) => !o && setStep('closed')}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Add a placeholder?</AlertDialogTitle>
            <AlertDialogDescription>
              A placeholder holds a spot for someone without an account. If you can, have them register
              before you add them to your team. Placeholders are mainly for players who don't want to register right away, so
              they can still play. If they register later, their stats move over to their account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {/* Two equal-width buttons side by side (Ed 2026-12-29: unequal widths looked odd). */}
          <AlertDialogFooter className="grid grid-cols-2 gap-2">
            <AlertDialogCancel className="mt-0 w-full">Back</AlertDialogCancel>
            <Button variant="outline" loadingText="none" className="w-full" onClick={() => setStep('form')}>Add anyway</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <CreatePlaceholderModal open={step === 'form'} onOpenChange={(o) => !o && setStep('closed')}
        onCreated={(m) => { onCreated({ ...m, bca_member_number: null, user_id: null }); setStep('closed'); }}
        teamId={teamId} teamName={teamName} captainName={captainName} />
    </>
  );
}
