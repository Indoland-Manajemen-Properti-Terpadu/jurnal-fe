import { useSearchParams } from 'react-router-dom';
import { monthRangeFromKey } from '../../domain/saleDateRange';
import { dateFilter, type DateRange } from '../../domain/saleListState';

export type SalesPeriod =
  | 'month'
  | 'lastMonth'
  | 'quarter'
  | 'year'
  | 'lastYear'
  | 'custom'
  | 'all';
const validPeriods: SalesPeriod[] = [
  'month',
  'lastMonth',
  'quarter',
  'year',
  'lastYear',
  'custom',
  'all',
];
const iso = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const salesPeriodRange = (period: SalesPeriod, now = new Date()): DateRange => {
  const year = now.getFullYear();
  const month = now.getMonth();
  switch (period) {
    case 'month':
      return [iso(new Date(year, month, 1)), iso(new Date(year, month + 1, 0))];
    case 'lastMonth':
      return [iso(new Date(year, month - 1, 1)), iso(new Date(year, month, 0))];
    case 'quarter': {
      const start = Math.floor(month / 3) * 3;
      return [iso(new Date(year, start, 1)), iso(new Date(year, start + 3, 0))];
    }
    case 'year':
      return [iso(new Date(year, 0, 1)), iso(new Date(year, 11, 31))];
    case 'lastYear':
      return [iso(new Date(year - 1, 0, 1)), iso(new Date(year - 1, 11, 31))];
    default:
      return [null, null];
  }
};

/** The URL owns the selection, so browser Back restores it after opening a document. */
export const useSalesPeriod = (allowAll = true) => {
  const [params, setParams] = useSearchParams();
  const legacyMonth = params.has('period') ? null : monthRangeFromKey(params.get('month'));
  const raw = params.get('period') as SalesPeriod;
  const period = legacyMonth
    ? 'custom'
    : validPeriods.includes(raw) && (allowAll || raw !== 'all')
      ? raw
      : 'month';
  const range: DateRange =
    legacyMonth ||
    (period === 'custom' ? [params.get('from'), params.get('to')] : salesPeriodRange(period));
  const update = (next: SalesPeriod, custom?: DateRange) => {
    const copy = new URLSearchParams(params);
    copy.delete('month');
    copy.set('period', next);
    if (next === 'custom' && custom) {
      if (custom[0]) copy.set('from', custom[0]);
      else copy.delete('from');
      if (custom[1]) copy.set('to', custom[1]);
      else copy.delete('to');
    } else {
      copy.delete('from');
      copy.delete('to');
    }
    setParams(copy, { replace: true });
  };
  const selection = new URLSearchParams({ period });
  if (period === 'custom') {
    if (range[0]) selection.set('from', range[0]);
    if (range[1]) selection.set('to', range[1]);
  }
  return {
    period,
    /** The same period for the address of another sales page. */
    linkQuery: selection.toString(),
    /** Clearing both dates means every date, for the cards and the list alike. */
    isAllDates: !range[0] && !range[1],
    range,
    setPeriod: (next: SalesPeriod) => update(next, next === 'custom' ? range : undefined),
    setRange: (next: DateRange) => update('custom', next),
    dates: dateFilter(range),
  };
};
