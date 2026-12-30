import { useQuery } from '@tanstack/react-query';
import type { SupportedLanguage } from '@/i18n';
import { getMonthlyTrend } from '@/module/dashboard/domain/dashboardMetrics';
import { getMonthRange, getMonthToDate } from '@/module/dashboard/domain/monthRange';
import {
  fetchCustomerInvoices,
  fetchDraftInvoiceCount,
  fetchInvoicedAndCollected,
  fetchPayables,
  fetchReceivables,
  fetchTopDebtors,
} from '@/module/dashboard/infrastructure/balancesApi';
import { profitLossApi } from '@/module/reports';
import { useMyGrants } from '@/module/user-management';
import { dashboardKeys } from './useDashboardQueries';

const STALE = 60_000;
const TREND_MONTHS = 6;

/** Menus whose read right the server checks for each figure. */
const MENU = {
  invoices: 'JP-SALES',
  receivables: 'JP-SALES-RPT',
  payables: 'JP-PURCH-RPT',
  profitLoss: 'JP-GL-PL',
} as const;

const today = () => getMonthToDate(new Date()).current.endDate;

/**
 * What this user may see here. Cards are not hidden before the rights are known, and their data is
 * asked for only once they are (`settled`), so a limited role never triggers a refusal.
 */
export const useDashboardRights = () => {
  const { canRead, isReady, isError } = useMyGrants();
  const allow = (menu: string) => !isReady || canRead(menu);
  return {
    settled: isReady || isError,
    invoices: allow(MENU.invoices),
    receivables: allow(MENU.receivables),
    payables: allow(MENU.payables),
    profitLoss: allow(MENU.profitLoss),
  };
};

export const useReceivables = (enabled: boolean) => {
  const asOf = today();
  return useQuery({
    queryKey: [...dashboardKeys.all, 'receivables', asOf],
    queryFn: () => fetchReceivables(asOf),
    staleTime: STALE,
    enabled,
  });
};

export const useTopDebtors = (enabled: boolean) =>
  useQuery({
    queryKey: [...dashboardKeys.all, 'top-debtors'],
    queryFn: () => fetchTopDebtors(5),
    staleTime: STALE,
    enabled,
  });

export const useCustomerInvoices = (customerId: string | undefined) =>
  useQuery({
    queryKey: [...dashboardKeys.all, 'customer-invoices', customerId],
    queryFn: () => fetchCustomerInvoices(customerId as string),
    staleTime: STALE,
    enabled: Boolean(customerId),
  });

export const useInvoiceTrend = (language: SupportedLanguage, enabled: boolean) => {
  const now = new Date();
  return useQuery({
    queryKey: [...dashboardKeys.all, 'invoice-trend', getMonthRange(now).startDate, language],
    queryFn: () =>
      Promise.all(
        getMonthlyTrend([], TREND_MONTHS, now, language).map(async (point, index) => ({
          ...point,
          ...(await fetchInvoicedAndCollected(getMonthRange(now, TREND_MONTHS - 1 - index))),
        }))
      ),
    staleTime: STALE,
    enabled,
  });
};

export const useDraftInvoiceCount = (enabled: boolean) =>
  useQuery({
    queryKey: [...dashboardKeys.all, 'draft-count'],
    queryFn: fetchDraftInvoiceCount,
    staleTime: STALE,
    enabled,
  });

export const usePayables = (enabled: boolean) => {
  const asOf = today();
  return useQuery({
    queryKey: [...dashboardKeys.all, 'payables', asOf],
    queryFn: () => fetchPayables(asOf),
    staleTime: STALE,
    enabled,
  });
};

/** Profit and loss of the month so far, with the same days of the previous month. */
export const useMonthProfit = (
  language: SupportedLanguage,
  fallbackMessage: string,
  enabled: boolean
) => {
  const { current, previous } = getMonthToDate(new Date());
  return useQuery({
    queryKey: [...dashboardKeys.all, 'month-profit', current.endDate, language],
    queryFn: async ({ signal }) => {
      const report = await profitLossApi.getReport(
        current,
        { lang: language, fallbackMessage, comparePeriod: previous },
        signal
      );
      return {
        period: current,
        summary: report.summary,
        previousProfit: report.statement?.compare?.totals.laba_bersih ?? null,
      };
    },
    staleTime: STALE,
    enabled,
  });
};
