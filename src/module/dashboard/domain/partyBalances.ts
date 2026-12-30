import { subtractAmounts, sumAmounts } from './dashboardMoney';
import type { AgingBucket } from './dashboardTypes';

/** What one customer owes, or what is owed to one vendor. */
export type PartyBalance = {
  id: string;
  name: string;
  count: number;
  total: number;
  /** Days since the oldest open document fell due; 0 while nothing is late. */
  overdueDays: number;
};

export type AmountCount = { amount: number; count: number };

export type ReceivablesOverview = {
  total: AmountCount;
  overdue: AmountCount;
  aging: Record<'current' | 'days1to30' | 'days31to60' | 'over60', AmountCount>;
};

export type PayablesOverview = {
  total: AmountCount;
  overdue: AmountCount;
  dueSoon: AmountCount;
  /** The rest of the total: due after seven days or without a due date. */
  later: AmountCount;
  vendorCount: number;
  topVendors: PartyBalance[];
};

export type PayableInvoice = {
  vendorId: string;
  dueDate: string;
  daysOverdue: number;
  remainingAmount: number;
};

const DAY_MS = 86_400_000;
const utcDay = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);

const total = (invoices: PayableInvoice[]): AmountCount => ({
  amount: sumAmounts(invoices.map((invoice) => invoice.remainingAmount)),
  count: invoices.length,
});

export const buildPayablesOverview = (
  asOf: string,
  vendors: Omit<PartyBalance, 'overdueDays'>[],
  invoices: PayableInvoice[],
  totals: AmountCount,
  limit = 3
): PayablesOverview => {
  const today = utcDay(asOf);
  const overdue = invoices.filter((invoice) => invoice.daysOverdue > 0);
  const dueSoon = invoices.filter((invoice) => {
    const due = utcDay(invoice.dueDate);
    return invoice.daysOverdue <= 0 && due >= today && due <= today + 7 * DAY_MS;
  });
  const late = total(overdue);
  const soon = total(dueSoon);
  return {
    total: totals,
    overdue: late,
    dueSoon: soon,
    later: {
      amount: Math.max(0, subtractAmounts(totals.amount, sumAmounts([late.amount, soon.amount]))),
      count: Math.max(0, totals.count - late.count - soon.count),
    },
    vendorCount: vendors.length,
    topVendors: [...vendors]
      .sort((a, b) => b.total - a.total)
      .slice(0, limit)
      .map((vendor) => ({
        ...vendor,
        overdueDays: Math.max(
          0,
          ...overdue
            .filter((invoice) => invoice.vendorId === vendor.id)
            .map((invoice) => invoice.daysOverdue)
        ),
      })),
  };
};

export const toAgingBuckets = (
  aging: ReceivablesOverview['aging'],
  labels: Record<keyof ReceivablesOverview['aging'], string>
): AgingBucket[] => [
  { key: 'current', label: labels.current, ...aging.current, color: 'teal' },
  { key: '1-30', label: labels.days1to30, ...aging.days1to30, color: 'yellow' },
  { key: '31-60', label: labels.days31to60, ...aging.days31to60, color: 'orange' },
  { key: '60+', label: labels.over60, ...aging.over60, color: 'red' },
];
