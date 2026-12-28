/**
 * @fileoverview InlineChangeButton
 *
 * Operators: the small "change" control that sits on the same line as a value in
 * the Schedule page's summary box (Starting Date, Season Length). On a phone it
 * shows as a short blue "Change" text link so the line doesn't wrap; on wider
 * screens it is a normal small outline button with the full label
 * (e.g. "Change Start Date").
 *
 * One button, styled per screen size, so screen readers and tests always see a
 * single control named by `label`.
 */
import { Button } from '@/components/ui/button';

interface InlineChangeButtonProps {
  /** Full name of the action, e.g. "Change Start Date". Shown on wider screens. */
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

export function InlineChangeButton({ label, onClick, disabled }: InlineChangeButtonProps) {
  return (
    <Button
      size="sm"
      variant="outline"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      loadingText="none"
      // Phones: drop the button chrome and show a plain blue link.
      className="max-sm:h-auto max-sm:p-0 max-sm:border-0 max-sm:bg-transparent max-sm:shadow-none max-sm:text-primary max-sm:underline"
    >
      <span className="sm:hidden">Change</span>
      <span className="max-sm:hidden">{label}</span>
    </Button>
  );
}
