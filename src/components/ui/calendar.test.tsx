/**
 * @fileoverview Tests for the Calendar popup's `allowedWeekdays` option: only the
 * listed nights of the week can be picked; every other day is greyed out.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Calendar } from './calendar';

const openPopup = async () => userEvent.click(screen.getByRole('button', { name: '📅' }));
const day = (n: number) => screen.getByRole('button', { name: String(n) });

describe('Calendar allowedWeekdays', () => {
  it('greys out every day but the allowed night (Tuesdays)', async () => {
    // December 2026: the 29th is a Tuesday, the 28th a Monday, the 30th a Wednesday.
    render(<Calendar value="2026-12-29" onChange={vi.fn()} allowedWeekdays={[2]} />);
    await openPopup();
    expect(day(29)).toBeEnabled();
    expect(day(22)).toBeEnabled();
    expect(day(28)).toBeDisabled();
    expect(day(30)).toBeDisabled();
  });

  it('allows any day when not set', async () => {
    render(<Calendar value="2026-12-29" onChange={vi.fn()} />);
    await openPopup();
    expect(day(28)).toBeEnabled();
    expect(day(30)).toBeEnabled();
  });

  it('greys out specific dates (a week off) among the allowed nights', async () => {
    render(<Calendar value="2026-12-29" onChange={vi.fn()} allowedWeekdays={[2]} disabledDates={['2026-12-22']} />);
    await openPopup();
    expect(day(22)).toBeDisabled();
    expect(day(29)).toBeEnabled();
  });
});
