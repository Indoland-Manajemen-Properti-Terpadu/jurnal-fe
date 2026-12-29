export const PURCHASE_PERIODS = [
  'this_month',
  'last_month',
  'this_quarter',
  'this_year',
  'last_year',
  'custom',
  'all',
] as const;

export type PurchasePeriodKey = (typeof PURCHASE_PERIODS)[number];

export const isPurchasePeriod = (value: string | null): value is PurchasePeriodKey =>
  PURCHASE_PERIODS.some((period) => period === value);

/** Calendar boundaries in the site's Asia/Jakarta timezone, including the full current period. */
export const purchasePeriodDates = (period: PurchasePeriodKey, now = new Date()) => {
  if (period === 'all' || period === 'custom') return { startDate: '', endDate: '' };
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now);
  const year = Number(parts.find((part) => part.type === 'year')?.value);
  const month = Number(parts.find((part) => part.type === 'month')?.value) - 1;
  const firstMonth = period === 'this_quarter' ? Math.floor(month / 3) * 3 : month;
  const start =
    period === 'last_month'
      ? new Date(Date.UTC(year, month - 1, 1))
      : new Date(
          Date.UTC(
            period === 'last_year' ? year - 1 : year,
            period === 'this_year' || period === 'last_year' ? 0 : firstMonth,
            1
          )
        );
  const end =
    period === 'last_month'
      ? new Date(Date.UTC(year, month, 0))
      : new Date(
          Date.UTC(
            period === 'last_year' ? year - 1 : year,
            period === 'this_year' || period === 'last_year'
              ? 12
              : firstMonth + (period === 'this_quarter' ? 3 : 1),
            0
          )
        );
  return { startDate: start.toISOString().slice(0, 10), endDate: end.toISOString().slice(0, 10) };
};

export const periodFromUrl = (params: URLSearchParams, allowAll = true) => {
  const requested =
    params.get('period') ??
    (params.has('startDate') || params.has('endDate') ? 'custom' : 'this_month');
  const period: PurchasePeriodKey =
    isPurchasePeriod(requested) && (allowAll || requested !== 'all') ? requested : 'this_month';
  const startDate = params.get('startDate') ?? '';
  const endDate = params.get('endDate') ?? '';
  return {
    period,
    ...(period === 'custom'
      ? {
          startDate: startDate && endDate && startDate > endDate ? endDate : startDate,
          endDate: startDate && endDate && startDate > endDate ? startDate : endDate,
        }
      : purchasePeriodDates(period)),
  };
};
