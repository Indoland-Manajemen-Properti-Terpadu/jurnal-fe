/**
 * Colors of dashboard marks by meaning, so one color never says two things on the page. Every mark
 * has a label beside it; `positiveText` and `dangerText` are the shades readable as text.
 */
export const tones = {
  /** Plain amounts and shares, nothing to act on. */
  neutral: 'blue.6',
  /** Money received, income, an improvement. */
  positive: 'green.6',
  /** Slightly late. */
  caution: 'yellow.5',
  /** Due soon, late, or an obligation. */
  warning: 'orange.6',
  /** Overdue, or taking away from profit. */
  danger: 'red.6',
  positiveText: 'var(--jurnal-color-success-strong)',
  dangerText: 'red.8',
} as const;

/** Text color of a signed result; zero keeps the default color. */
export const signTone = (value: number): string | undefined => {
  if (value === 0) return undefined;
  return value > 0 ? tones.positiveText : tones.dangerText;
};
