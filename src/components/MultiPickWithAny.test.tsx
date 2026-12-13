/**
 * @fileoverview MultiPickWithAny: "Any" picks every option (and clears them
 * when pressed again), shows as pressed only when every option is picked, and
 * single options toggle on and off. Picked buttons are aria-pressed (readable
 * without color).
 */

import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MultiPickWithAny } from './MultiPickWithAny';
import { BOUNCE_WINDOW_MS } from '@/components/ui/button';

const GAMES = [
  { value: 'eight_ball', label: '8-ball' },
  { value: 'nine_ball', label: '9-ball' },
  { value: 'ten_ball', label: '10-ball' },
];

/** Holds the picks like a real form would, and prints them. */
function Harness({ start = [] }: { start?: string[] }) {
  const [value, setValue] = useState<string[]>(start);
  return (
    <>
      <MultiPickWithAny label="Games" options={GAMES} value={value} onChange={setValue} />
      <p>picked: {value.join(',')}</p>
    </>
  );
}

const pressed = (name: string) => screen.getByRole('button', { name }).getAttribute('aria-pressed');

/** A person's second press of the same button, after its bounce lock. */
const pressAgain = (name: string) => {
  vi.setSystemTime(Date.now() + BOUNCE_WINDOW_MS);
  fireEvent.click(screen.getByRole('button', { name }));
};

describe('MultiPickWithAny', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('Any picks every option, and pressing it again clears them', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Any' }));
    expect(screen.getByText('picked: eight_ball,nine_ball,ten_ball')).toBeTruthy();
    expect(pressed('Any')).toBe('true');
    pressAgain('Any');
    expect(screen.getByText('picked:')).toBeTruthy();
    expect(pressed('Any')).toBe('false');
  });

  it('un-picking one option turns Any off; picking the last one turns it on', () => {
    render(<Harness start={['eight_ball', 'nine_ball', 'ten_ball']} />);
    fireEvent.click(screen.getByRole('button', { name: '9-ball' }));
    expect(pressed('Any')).toBe('false');
    expect(pressed('9-ball')).toBe('false');
    expect(pressed('8-ball')).toBe('true');
    pressAgain('9-ball');
    expect(pressed('Any')).toBe('true');
  });
});
