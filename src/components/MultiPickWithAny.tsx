/**
 * @fileoverview A row of pick-as-many-as-you-like buttons with an "Any" button
 * in front (Ed, 2026-12-08, Player Pool interests: days of the week, games).
 *
 * "Any" is a shortcut, not a separate answer: pressing it picks every option,
 * so the player SEES what Any means; pressing it again clears them all. Any
 * shows as pressed whenever every option is picked, and un-picking one option
 * turns it off. Picked buttons show a check mark and are aria-pressed, so a
 * choice never depends on color alone (Ed is colorblind).
 *
 * Generic on purpose (a list of value/label options), so other screens can use it.
 *
 * @example
 * <MultiPickWithAny label="Days" options={WEEKDAYS} value={nights} onChange={setNights} />
 */

import { Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

interface MultiPickWithAnyProps<T extends string> {
  /** Heading above the buttons; also names the group for screen readers. */
  label: string;
  options: { value: T; label: string }[];
  /** What is picked now. */
  value: T[];
  onChange: (next: T[]) => void;
}

/** One toggle button: check mark + aria-pressed when on. */
function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) {
  return (
    // allowRapidClicks: picking Sunday then Monday quickly is normal here, not
    // an accidental double-submit, so the Button keeps only its short bounce
    // lock (which drops a worn mouse's extra click).
    <Button type="button" size="sm" variant={on ? 'default' : 'outline'} loadingText="none" allowRapidClicks
      aria-pressed={on} onClick={onClick}>
      {on && <Check className="h-4 w-4" />}
      {children}
    </Button>
  );
}

/** "Any" + one button per option. */
export function MultiPickWithAny<T extends string>({ label, options, value, onChange }: MultiPickWithAnyProps<T>) {
  const all = options.every((o) => value.includes(o.value));
  const toggle = (v: T) => onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  return (
    <div className="space-y-2" role="group" aria-label={label}>
      <Label>{label}</Label>
      <div className="flex flex-wrap gap-1">
        <Toggle on={all} onClick={() => onChange(all ? [] : options.map((o) => o.value))}>Any</Toggle>
        {options.map((o) => (
          <Toggle key={o.value} on={value.includes(o.value)} onClick={() => toggle(o.value)}>{o.label}</Toggle>
        ))}
      </div>
    </div>
  );
}
