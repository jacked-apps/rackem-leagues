/**
 * @fileoverview SeasonIntroStep — explains what's about to happen
 *
 * Shows different messaging for first season vs subsequent seasons.
 * For the first season, displays the inherited start date from the league.
 * Reads context from the wizard's form data (injected by the config).
 */

import { useEffect } from 'react';
import { toast } from '@/lib/toast';
import { getDayOfWeekName } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import type { WizardStepProps } from '@/wizards/shared';
import type { SeasonWizardFormData } from '../seasonWizardTypes';

interface IntroValue {
  leagueStartDate: string;
  hasExistingSeasons: boolean;
}

export function SeasonIntroStep({
  value,
  onChange,
  formData,
}: WizardStepProps<IntroValue | undefined, SeasonWizardFormData>) {
  // Flow context is injected into formData._flowContext by WizardFlowStageRenderer.
  // `previousSeasonLastWeekDate` is set by the next-season flow's stage detection
  // when a prior season exists — its presence is the canonical signal that this
  // is a SUBSEQUENT-season run (vs first-time league creation).
  const flowContext = (formData as Record<string, unknown>)._flowContext as
    | { leagueStartDate?: string; previousSeasonLastWeekDate?: string }
    | undefined;

  const hasExistingSeasons = !!flowContext?.previousSeasonLastWeekDate;
  const isFirst = !hasExistingSeasons;
  const startDate = value?.leagueStartDate ?? flowContext?.leagueStartDate;

  // Save the intro context to formData on mount so the summary can read it +
  // downstream steps (SeasonStartDateStep's showIf gate) can route correctly.
  useEffect(() => {
    if (!value && startDate) {
      onChange({ leagueStartDate: startDate, hasExistingSeasons });
    }
  }, [startDate, hasExistingSeasons]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-4 max-w-lg">
      {isFirst ? (
        <FirstSeasonIntro startDate={startDate} />
      ) : (
        <NextSeasonIntro />
      )}
    </div>
  );
}

function FirstSeasonIntro({
  startDate,
}: {
  startDate: string | undefined;
}) {
  // TODO: Implement "start over" — needs confirmation dialog + league delete mutation.
  // See TODO-season-preferences-editor.md and the team cascade delete warnings.
  const handleStartOver = () => {
    toast.info('Coming soon — for now, delete the league from the dashboard and start fresh.');
  };

  return (
    <>
      <h3 className="text-xl font-bold text-foreground">Create Your First Season</h3>
      <p className="text-foreground">
        Here you&rsquo;ll set up the details for your first season
        — how many weeks of regular play and how playoffs are structured.
      </p>
      <p className="text-foreground">
        These choices will become your defaults for future seasons.
        They can be changed season to season, so don&rsquo;t worry
        about getting it perfect the first time.
      </p>
      {startDate && (
        <div className="p-4 bg-info/10 border border-info/40 rounded-lg">
          <p className="text-foreground">
            Your start date:{' '}
            <strong>{getDayOfWeekName(startDate)}, {formatDate(startDate)}</strong>
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            This will be the first day of this season. If this date is
            incorrect, you&rsquo;ll need to start over with a new league.
          </p>
          <Button
            variant="ghost"
            onClick={handleStartOver}
            className="mt-2 text-sm text-destructive hover:text-destructive/80 p-0 h-auto"
          >
            Start over with a different date
          </Button>
        </div>
      )}
      <p className="text-sm text-muted-foreground">
        Click Next to set the season length and playoff format.
      </p>
    </>
  );
}

function NextSeasonIntro() {
  return (
    <>
      <h3 className="text-xl font-bold text-foreground">Create Your Next Season</h3>
      <p className="text-foreground">
        Starting a new season. You&rsquo;ll pick a start date and
        confirm the season length and playoff format.
      </p>
      <p className="text-foreground">
        Your previous season&rsquo;s settings are used as defaults.
        Adjust anything that needs to change, or just confirm and
        move on.
      </p>
      <p className="text-sm text-muted-foreground">
        Click Next to get started.
      </p>
    </>
  );
}

/** Format ISO date for display: "April 14, 2026" */
function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}
