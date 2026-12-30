import apiClient from '@/lib/http/apiClient';
import type { BalanceSheetSummary, PeriodInfo, SaleSummary } from '../domain/dashboardTypes';
import type { DateRange } from '../domain/monthRange';
import type { ApiEnvelope, BalanceSheetDto, SalesPageDto } from './dashboardDto';
import { mapBalanceSheet, mapPeriods, mapSale, mapSales, toNumber } from './dashboardMapper';

/**
 * Endpoints verified against `Jurnal Proapps.postman_collection.json`.
 */
export const DASHBOARD_ENDPOINTS = {
  balanceSheet: '/v1/reports/balance-sheet',
  sales: '/v1/sales',
  pendingCount: '/v1/pending-changes/count',
  periods: '/v1/accounting-periods',
  contacts: '/v1/contacts',
} as const;

export const fetchBalanceSheet = async (endDate: string): Promise<BalanceSheetSummary> => {
  const { data } = await apiClient.get<ApiEnvelope<BalanceSheetDto | null>>(
    DASHBOARD_ENDPOINTS.balanceSheet,
    { params: { date: endDate, endDate } }
  );
  return mapBalanceSheet(data.data ?? {}, endDate);
};

type SalesPage = { items: SaleSummary[]; total: number };

const fetchSalesPage = async (
  page: number,
  limit: number,
  range?: DateRange
): Promise<SalesPage> => {
  const { data } = await apiClient.get<ApiEnvelope<SalesPageDto | null>>(
    DASHBOARD_ENDPOINTS.sales,
    { params: { page, limit, ...range } }
  );
  const raw = data.data ?? {};
  const list = mapSales(raw.data);
  return {
    total: toNumber(raw.pagination?.total) || list.length,
    items: list.map(mapSale),
  };
};

export const fetchRecentSales = (limit: number): Promise<SalesPage> => fetchSalesPage(1, limit);

const MONTH_PAGE = 100;

/** Reads every page, so the month's total never stops at the first hundred invoices. */
export const fetchMonthSales = async (range: DateRange): Promise<SaleSummary[]> => {
  const first = await fetchSalesPage(1, MONTH_PAGE, range);
  const pages = Math.ceil(first.total / MONTH_PAGE);
  const items = [...first.items];
  for (let page = 2; page <= pages; page += 1) {
    items.push(...(await fetchSalesPage(page, MONTH_PAGE, range)).items);
  }
  return items;
};

export const fetchPendingCount = async (): Promise<number> => {
  const { data } = await apiClient.get<ApiEnvelope<{ count?: number } | null>>(
    DASHBOARD_ENDPOINTS.pendingCount
  );
  return toNumber(data.data?.count);
};

export const fetchPeriods = async (): Promise<PeriodInfo[]> => {
  const { data } = await apiClient.get<ApiEnvelope<{ results?: unknown } | null>>(
    DASHBOARD_ENDPOINTS.periods
  );
  return mapPeriods(data.data?.results);
};

export const fetchContactTotal = async (): Promise<number> => {
  const { data } = await apiClient.get<ApiEnvelope<{ pagination?: { total?: unknown } } | null>>(
    DASHBOARD_ENDPOINTS.contacts,
    { params: { page: 1, limit: 1 } }
  );
  return toNumber(data.data?.pagination?.total);
};
