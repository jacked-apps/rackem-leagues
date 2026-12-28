/**
 * @fileoverview Tests for the operator's Change Start Date button + dialog:
 * locked once games are played, refuses a different night of the week, and
 * calls the apply step with the picked date.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChangeStartDateDialog } from './ChangeStartDateDialog';
import { toast } from '@/lib/toast';

const seasonHasPlay = vi.fn();
const applySeasonStartChange = vi.fn();
vi.mock('@/utils/applySeasonStartChange', () => ({
  seasonHasPlay: (...a: unknown[]) => seasonHasPlay(...a),
  applySeasonStartChange: (...a: unknown[]) => applySeasonStartChange(...a),
}));
vi.mock('@/lib/toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
// Stand-in for the calendar popup: a plain text box carrying the ISO date.
vi.mock('@/components/ui/calendar', () => ({
  Calendar: ({ value, onChange, allowedWeekdays, disabledDates }: {
    value: string; onChange: (d: string) => void; allowedWeekdays?: number[]; disabledDates?: string[];
  }) => (
    <input
      aria-label="new start"
      data-allowed={allowedWeekdays?.join(',')}
      data-disabled-dates={disabledDates?.join(',')}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  ),
}));

const pick = async (date: string) => {
  const box = screen.getByLabelText('new start');
  await userEvent.clear(box);
  await userEvent.type(box, date);
};

describe('ChangeStartDateDialog', () => {
  beforeEach(() => {
    seasonHasPlay.mockReset();
    applySeasonStartChange.mockReset();
  });

  it('is locked once games have been played', async () => {
    seasonHasPlay.mockResolvedValue(true);
    render(<ChangeStartDateDialog seasonId="s1" currentStart="2046-07-04" weeksOff={[]} onApplied={vi.fn()} />);
    expect(await screen.findByText(/Locked: games have been played/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Change Start Date' })).toBeDisabled();
  });

  it('stays open after the first night passed if no games were played (delayed league)', async () => {
    seasonHasPlay.mockResolvedValue(false);
    render(<ChangeStartDateDialog seasonId="s1" currentStart="2020-01-01" weeksOff={[]} onApplied={vi.fn()} />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Change Start Date' })).toBeEnabled());
    expect(screen.queryByText(/Locked/)).not.toBeInTheDocument();
  });

  it('refuses a different night of the week', async () => {
    seasonHasPlay.mockResolvedValue(false);
    render(<ChangeStartDateDialog seasonId="s1" currentStart="2046-07-04" weeksOff={[]} onApplied={vi.fn()} />);
    const open = screen.getByRole('button', { name: 'Change Start Date' });
    await waitFor(() => expect(open).toBeEnabled());
    await userEvent.click(open);
    // The picker only offers the league's night (Wednesday = 3)...
    expect(screen.getByLabelText('new start')).toHaveAttribute('data-allowed', '3');
    // ...and a typed-in other night is still refused.
    await pick('2046-07-12');
    expect(screen.getByText(/That's a Thursday. This league plays on Wednesdays./)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Move season' })).toBeDisabled();
  });

  it('moves the season to the picked night', async () => {
    seasonHasPlay.mockResolvedValue(false);
    applySeasonStartChange.mockResolvedValue({ success: true, newStartDate: '2046-07-18', newEndDate: '2046-08-08' });
    const onApplied = vi.fn();
    render(<ChangeStartDateDialog seasonId="s1" currentStart="2046-07-04" weeksOff={[]} onApplied={onApplied} />);
    const open = screen.getByRole('button', { name: 'Change Start Date' });
    await waitFor(() => expect(open).toBeEnabled());
    await userEvent.click(open);
    await pick('2046-07-18');
    await userEvent.click(screen.getByRole('button', { name: 'Move season' }));
    expect(applySeasonStartChange).toHaveBeenCalledWith('s1', '2046-07-18');
    await waitFor(() => expect(onApplied).toHaveBeenCalled());
  });

  it('a real failure shows the message plus a coded error with the step detail', async () => {
    seasonHasPlay.mockResolvedValue(false);
    applySeasonStartChange.mockResolvedValue({
      success: false,
      error: 'The start date could not be changed. Nothing was changed. Please try again.',
      errorCode: 'SCH-02',
      detail: 'START_STEP_FAILED: failed while landing week dates | step=landing week dates',
    });
    const onApplied = vi.fn();
    render(<ChangeStartDateDialog seasonId="s1" currentStart="2046-07-04" weeksOff={[]} onApplied={onApplied} />);
    const open = screen.getByRole('button', { name: 'Change Start Date' });
    await waitFor(() => expect(open).toBeEnabled());
    await userEvent.click(open);
    await pick('2046-07-18');
    await userEvent.click(screen.getByRole('button', { name: 'Move season' }));
    expect(await screen.findByText(/Nothing was changed/)).toBeInTheDocument();
    expect(toast.error).toHaveBeenCalledWith(
      'The start date could not be changed. Nothing was changed. Please try again.',
      { errorCode: 'SCH-02', detail: 'START_STEP_FAILED: failed while landing week dates | step=landing week dates' },
    );
    expect(onApplied).not.toHaveBeenCalled();
  });

  it('a blacked-out week off is greyed out, and typing it shows the reminder', async () => {
    seasonHasPlay.mockResolvedValue(false);
    render(
      <ChangeStartDateDialog
        seasonId="s1"
        currentStart="2046-07-04"
        weeksOff={[{ date: '2046-07-18', label: 'Fair Week' }]}
        onApplied={vi.fn()}
      />,
    );
    const open = screen.getByRole('button', { name: 'Change Start Date' });
    await waitFor(() => expect(open).toBeEnabled());
    await userEvent.click(open);
    expect(screen.getByLabelText('new start')).toHaveAttribute('data-disabled-dates', '2046-07-18');
    await pick('2046-07-18');
    expect(
      screen.getByText('Fair Week is blacked out on this date. Remove that week off to start the league on this date.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Move season' })).toBeDisabled();
  });
});
