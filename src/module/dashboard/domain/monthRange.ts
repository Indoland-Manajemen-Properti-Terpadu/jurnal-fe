export type DateRange = { startDate: string; endDate: string };

const iso = (year: number, month: number, day: number): string => {
  const date = new Date(year, month, day);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${mm}-${dd}`;
};

const lastDay = (year: number, month: number): number => new Date(year, month + 1, 0).getDate();

/** A calendar month, `monthsAgo` before the month of `now`. */
export const getMonthRange = (now: Date, monthsAgo = 0): DateRange => {
  const month = now.getMonth() - monthsAgo;
  return {
    startDate: iso(now.getFullYear(), month, 1),
    endDate: iso(now.getFullYear(), month, lastDay(now.getFullYear(), month)),
  };
};

/**
 * The month so far and the same days of the previous month. A full month is compared with the full
 * previous month, and a day the previous month does not have falls back to its last day.
 */
export const getMonthToDate = (now: Date): { current: DateRange; previous: DateRange } => {
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();
  const previousLast = lastDay(year, month - 1);
  const previousDay = day === lastDay(year, month) ? previousLast : Math.min(day, previousLast);
  return {
    current: { startDate: iso(year, month, 1), endDate: iso(year, month, day) },
    previous: {
      startDate: iso(year, month - 1, 1),
      endDate: iso(year, month - 1, previousDay),
    },
  };
};
