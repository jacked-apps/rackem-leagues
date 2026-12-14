/**
 * @fileoverview Shows text with the part that matches a search marked, so a
 * result says WHERE it matched: typing "91" marks the "91" in "89101".
 *
 * Generic on purpose: any search results list can wrap its text in it (Ed,
 * 2026-12-08: "we do a lot of these"). Matching ignores case and marks every
 * place the search appears. A spelling-tolerant match (search found
 * "Billiards" for "biliards") has no exact letters to mark, so it shows plain.
 *
 * The mark is bold, full-strength text with NO background (Ed, 2026-12-08): a
 * bright, rounded, padded highlight hid the letters right before and after it.
 * Bold reads without color (Ed is colorblind), and full-strength text stands
 * out inside a grey detail line. No fixed background, so text-foreground is
 * safe in both light and dark mode. The bare <mark> tag is kept so screen
 * readers still announce it.
 *
 * @example
 * <HighlightMatch text="Zip: 89101" query="91" />  // Zip: 8<mark>91</mark>01
 */

/** Escape regex special characters so a typed "." or "(" is just a character. */
function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

interface HighlightMatchProps {
  /** The text to show. */
  text: string;
  /** What the person searched for; blank shows the text plain. */
  query: string;
}

/** Text with each case-insensitive occurrence of `query` marked. */
export function HighlightMatch({ text, query }: HighlightMatchProps) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  // A capturing split keeps the matches at the odd positions. split() always
  // splits at EVERY match, so the regex needs no 'g' flag, only 'i' (any case).
  const parts = text.split(new RegExp(`(${escapeRegExp(q)})`, 'i'));
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="bg-transparent font-bold text-foreground">{part}</mark>
        ) : (
          part
        ),
      )}
    </>
  );
}
