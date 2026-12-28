/**
 * @fileoverview ChangeStartDateDialog
 *
 * Operators: the "Change Start Date" button on a season's Schedule page and the
 * dialog it opens. The operator picks a new first night (same night of the week);
 * every week moves with it, matchups stay with their weeks, and holiday / championship
 * weeks off stay on their real dates. Only a season that hasn't started can move: the
 * button locks once its first night has passed or any game has been played (the
 * operator uses "Insert Week Off" instead).
 *
 * The work is done by `applySeasonStartChange`; this file is only the UI.
 */
import { useEffect, useState } from 'react';
import { toast } from '@/lib/toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { formatLocalDate, getDayOfWeekName, parseLocalDate } from '@/utils/formatters';
import { applySeasonStartChange, seasonHasPlay } from '@/utils/applySeasonStartChange';
import { InlineChangeButton } from './InlineChangeButton';

interface ChangeStartDateDialogProps {
  seasonId: string;
  /** The season's current first night, YYYY-MM-DD. */
  currentStart: string;
  /** Called after a successful change so the page reloads the schedule. */
  onApplied: () => void;
}

const fmt = (iso: string) =>
  parseLocalDate(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });

export function ChangeStartDateDialog({ seasonId, currentStart, onApplied }: ChangeStartDateDialogProps) {
  const [open, setOpen] = useState(false);
  const [locked, setLocked] = useState<boolean | null>(null);
  const [newStart, setNewStart] = useState(currentStart);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Lock the button once games have been played (re-checked when the start changes).
  useEffect(() => {
    let live = true;
    seasonHasPlay(seasonId)
      .then((played) => live && setLocked(played))
      .catch(() => live && setLocked(false));
    return () => { live = false; };
  }, [seasonId, currentStart]);

  const today = formatLocalDate(new Date());
  const started = currentStart < today;
  const night = getDayOfWeekName(currentStart);
  const inPast = newStart < today;
  const wrongNight = getDayOfWeekName(newStart) !== night;
  const unchanged = newStart === currentStart;

  const openDialog = () => {
    setNewStart(currentStart);
    setError(null);
    setOpen(true);
  };

  const handleConfirm = async () => {
    setProcessing(true);
    setError(null);
    const result = await applySeasonStartChange(seasonId, newStart);
    setProcessing(false);
    if (!result.success) {
      setError(result.error ?? 'Could not change the start date. Please try again.');
      return;
    }
    toast.success(`Season now starts ${fmt(newStart)}${result.newEndDate ? ` and ends ${fmt(result.newEndDate)}` : ''}.`);
    setOpen(false);
    onApplied();
  };

  return (
    <>
      <InlineChangeButton label="Change Start Date" disabled={started || locked !== false} onClick={openDialog} />
      {/* basis-full drops the hint onto its own line inside the parent's flex row. */}
      {(started || locked) && (
        <p className="basis-full text-xs text-muted-foreground">
          {started ? 'Locked: the season has started.' : 'Locked: games have been played.'}
        </p>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change start date</DialogTitle>
            <DialogDescription>
              The season starts {fmt(currentStart)}. Pick a new first {night}. Every week
              moves with it and the matchups stay the same. Holiday and championship weeks
              off stay on their dates.
            </DialogDescription>
          </DialogHeader>

          <div className="py-2 space-y-2 text-sm">
            <Calendar value={newStart} minDate={today} onChange={(d) => { setNewStart(d); setError(null); }} />
            {wrongNight && (
              <p className="text-destructive font-medium">
                That's a {getDayOfWeekName(newStart)}. This league plays on {night}s.
              </p>
            )}
            {inPast && <p className="text-destructive font-medium">Pick today or a later date.</p>}
            {error && <p className="text-destructive font-medium">{error}</p>}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={processing} loadingText="none">
              Cancel
            </Button>
            <Button
              onClick={handleConfirm}
              disabled={wrongNight || unchanged || inPast}
              isLoading={processing}
              loadingText="Moving..."
            >
              Move season
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
