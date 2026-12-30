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
  /** The counts are missing when the response lists no bills. */
  overdue: { amount: number; count?: number };
  /** Missing when the response lists no bills: due dates are then unknown. */
  dueSoon?: AmountCount;
  /** The rest of the total. */
  later: { amount: number; count?: number };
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
  invoices: PayableInvoice[] | undefined,
  totals: AmountCount,
  limit = 3,
  agedOverdue = 0
): PayablesOverview => {
  const today = utcDay(asOf);
  const overdue = (invoices ?? []).filter((invoice) => invoice.daysOverdue > 0);
  const dueSoon = (invoices ?? []).filter((invoice) => {
    const due = utcDay(invoice.dueDate);
    return invoice.daysOverdue <= 0 && due >= today && due <= today + 7 * DAY_MS;
  });
  const late = total(overdue);
  const soon = total(dueSoon);
  const rest = (used: number[]) => Math.max(0, subtractAmounts(totals.amount, sumAmounts(used)));
  return {
    total: totals,
    ...(invoices
      ? {
          overdue: late,
          dueSoon: soon,
          later: {
            amount: rest([late.amount, soon.amount]),
            count: Math.max(0, totals.count - late.count - soon.count),
          },
        }
      : { overdue: { amount: agedOverdue }, later: { amount: rest([agedOverdue]) } }),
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
