import type { PeriodPreset } from './reportFormat';

/** What the date filter shows. The report itself keeps the last valid date (see `agingDateOf`). */
export interface AgingPeriod {
  preset: PeriodPreset;
  date: string | null;
}

export const AGING_PRESETS = [
  'this_month',
  'last_month',
  'this_quarter',
  'this_year',
  'last_year',
  'custom',
] as const satisfies readonly PeriodPreset[];

const FIRST_DATE = '2000-01-01';

/** Today in the site's timezone (`yyyy-MM-dd`), whatever the timezone of the browser. */
export const jakartaToday = (): string =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

/** Aging is a position: a period stands for its last day, and a running period for today. */
export const agingDateOf = ({ preset, date }: AgingPeriod, today: string): string | null => {
  const [year, month] = today.split('-').map(Number);
  if (preset === 'custom') return date;
  if (preset === 'last_year') return `${year - 1}-12-31`;
  // Day 0 of this month is the last day of the previous one.
  const lastMonthEnd = new Date(Date.UTC(year, month - 1, 0)).toISOString().slice(0, 10);
  if (preset === 'last_month') return lastMonthEnd;
  return today;
};

export type AgingDateProblem = 'required' | 'future';

export const agingDateProblem = (date: string | null, today: string): AgingDateProblem | null => {
  if (!date) return 'required';
  return date > today ? 'future' : null;
};

/** Whether the report may be asked for this date; a year still being typed (0202) is not a date yet. */
export const isAgingDate = (date: string | null, today: string): date is string =>
  Boolean(date) && !agingDateProblem(date, today) && date! >= FIRST_DATE;
