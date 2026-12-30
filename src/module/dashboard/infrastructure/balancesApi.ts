import apiClient from '@/lib/http/apiClient';
import { sumAmounts } from '../domain/dashboardMoney';
import type { SaleSummary } from '../domain/dashboardTypes';
import type { DateRange } from '../domain/monthRange';
import {
  buildPayablesOverview,
  type AmountCount,
  type PartyBalance,
  type PayablesOverview,
  type ReceivablesOverview,
} from '../domain/partyBalances';
import type { ApiEnvelope, SaleDto } from './dashboardDto';
import { mapSale, toMoney, toNumber } from './dashboardMapper';

export const BALANCE_ENDPOINTS = {
  receivables: '/v1/sales/receivables/workbench',
  receivableCustomers: '/v1/sales/receivables/workbench/customers',
  receivableInvoices: '/v1/sales/receivables/workbench/invoices',
  receivablesSummary: '/v1/sales/receivables/summary',
  statusCounts: '/v1/sales/status-counts',
  payables: '/v1/purchase-bills/payables/by-supplier',
} as const;

type AmountDto = { amount?: unknown; count?: unknown } | null;
type PartyDto = { id?: string; name?: string; displayName?: string } | null;
type AgingDto = Partial<
  Record<'current' | 'days1to30' | 'days31to60' | 'days61to90' | 'over90', AmountDto>
>;
type PageDto<T> = { data?: T[]; pagination?: { total?: unknown } };

const get = async <T>(url: string, params?: Record<string, unknown>): Promise<T> =>
  (await apiClient.get<ApiEnvelope<T>>(url, { params })).data.data;

const amountCount = (dto?: AmountDto): AmountCount => ({
  amount: toMoney(dto?.amount),
  count: toNumber(dto?.count),
});

const partyName = (dto?: PartyDto) => dto?.name || dto?.displayName || '';

/** Balances of every open invoice as of a date: the figures of the accounts receivable page. */
export const fetchReceivables = async (asOf: string): Promise<ReceivablesOverview> => {
  const dto = await get<{ summary?: { total?: AmountDto; overdue?: AmountDto }; aging?: AgingDto }>(
    BALANCE_ENDPOINTS.receivables,
    { asOf }
  );
  const late = [amountCount(dto.aging?.days61to90), amountCount(dto.aging?.over90)];
  return {
    total: amountCount(dto.summary?.total),
    overdue: amountCount(dto.summary?.overdue),
    aging: {
      current: amountCount(dto.aging?.current),
      days1to30: amountCount(dto.aging?.days1to30),
      days31to60: amountCount(dto.aging?.days31to60),
      over60: {
        amount: sumAmounts(late.map((bucket) => bucket.amount)),
        count: late[0].count + late[1].count,
      },
    },
  };
};

export const fetchTopDebtors = async (limit: number): Promise<PartyBalance[]> => {
  const page = await get<
    PageDto<{
      customer?: PartyDto;
      invoiceCount?: unknown;
      total?: unknown;
      maxDaysOverdue?: unknown;
    }>
  >(BALANCE_ENDPOINTS.receivableCustomers, { page: 1, limit, sortBy: 'total', sortOrder: 'desc' });
  return (page.data ?? []).map((row) => ({
    id: row.customer?.id ?? '',
    name: partyName(row.customer),
    count: toNumber(row.invoiceCount),
    total: toMoney(row.total),
    overdueDays: Math.max(0, toNumber(row.maxDaysOverdue)),
  }));
};

/** Open invoices of one customer, oldest due date first. */
export const fetchCustomerInvoices = async (
  customer: string
): Promise<{ items: SaleSummary[]; total: number }> => {
  const page = await get<PageDto<Omit<SaleDto, 'customer'> & { customer?: PartyDto }>>(
    BALANCE_ENDPOINTS.receivableInvoices,
    { page: 1, limit: 100, customer, sortBy: 'dueDate', sortOrder: 'asc' }
  );
  const items = (page.data ?? []).map((row) =>
    mapSale({ ...row, customer: { displayName: partyName(row.customer) } })
  );
  return { items, total: toNumber(page.pagination?.total) || items.length };
};

/** What was invoiced in a period and how much of it has been paid so far, over every invoice. */
export const fetchInvoicedAndCollected = async (range: DateRange) => {
  const dto = await get<{ billed?: unknown; received?: unknown } | null>(
    BALANCE_ENDPOINTS.receivablesSummary,
    range
  );
  return { invoiced: toMoney(dto?.billed), collected: toMoney(dto?.received) };
};

export const fetchDraftInvoiceCount = async (): Promise<number> =>
  toNumber((await get<{ DRAFT?: unknown } | null>(BALANCE_ENDPOINTS.statusCounts))?.DRAFT);

/** Unpaid vendor bills and expenses as of a date: the figures of the accounts payable page. */
export const fetchPayables = async (asOf: string): Promise<PayablesOverview> => {
  const dto = await get<{
    rows?: { vendor?: PartyDto; billCount?: unknown; totalRemaining?: unknown }[];
    totals?: {
      billCount?: unknown;
      totalRemaining?: unknown;
      days1to30?: unknown;
      days31to60?: unknown;
      days61to90?: unknown;
      over90?: unknown;
    };
    invoices?: {
      vendor?: PartyDto;
      dueDate?: string | null;
      daysOverdue?: unknown;
      remainingAmount?: unknown;
    }[];
  }>(BALANCE_ENDPOINTS.payables, { asOf });
  return buildPayablesOverview(
    asOf,
    (dto.rows ?? []).map((row) => ({
      id: row.vendor?.id ?? '',
      name: partyName(row.vendor),
      count: toNumber(row.billCount),
      total: toMoney(row.totalRemaining),
    })),
    dto.invoices?.map((invoice) => ({
      vendorId: invoice.vendor?.id ?? '',
      dueDate: invoice.dueDate ?? '',
      daysOverdue: toNumber(invoice.daysOverdue),
      remainingAmount: toMoney(invoice.remainingAmount),
    })),
    { amount: toMoney(dto.totals?.totalRemaining), count: toNumber(dto.totals?.billCount) },
    3,
    sumAmounts(
      [
        dto.totals?.days1to30,
        dto.totals?.days31to60,
        dto.totals?.days61to90,
        dto.totals?.over90,
      ].map(toMoney)
    )
  );
};
