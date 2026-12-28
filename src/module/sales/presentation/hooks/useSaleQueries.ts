import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { fetchContact, fetchContacts } from '@/module/contacts';
import { fetchProducts, fetchTaxes } from '@/module/products';
import { getSimpleAccounts } from '@/module/chart-of-accounts';
import { retryUnlessNotFound } from '../../infrastructure/saleErrors';
import type { SaleListParams } from '../../domain/sale';
import { withContactDetails, type CustomerSummary } from '../../domain/saleCustomer';
import type { SalePaymentListParams } from '../../domain/salePaymentList';
import { depositAccountOptions } from '../../domain/saleDeposit';
import { fetchSalesOverview } from '../../infrastructure/salesOverviewApi';
import {
  fetchOverpaymentAccount,
  fetchPaymentMethods,
  fetchSalePaymentTerms,
  fetchPublicInvoice,
  fetchSaleDetail,
  fetchSaleTags,
  fetchSalePaymentSummary,
  fetchSalePayments,
  fetchSales,
} from '../../infrastructure/saleApi';
import {
  fetchReceivablesSummary,
  fetchSaleStatusCounts,
  type ReceivablesRange,
  type StatusCountFilters,
} from '../../infrastructure/saleReceivablesApi';

export const saleKeys = {
  all: ['sales'] as const,
  lists: () => [...saleKeys.all, 'list'] as const,
  list: (params: SaleListParams) => [...saleKeys.lists(), params] as const,
  details: () => [...saleKeys.all, 'detail'] as const,
  detail: (id: string) => [...saleKeys.details(), id] as const,
  paymentMethods: () => ['sales', 'payment-methods'] as const,
  paymentList: (params: SalePaymentListParams) => ['sales', 'payment-list', params] as const,
  paymentSummary: (params: { startDate?: string; endDate?: string; period?: string }) =>
    ['sales', 'payment-summary', params] as const,
  paymentDetail: (id: string) => ['sales', 'payment-detail', id] as const,
  products: () => ['sales', 'products'] as const,
  taxes: () => ['sales', 'taxes'] as const,
  paymentTerms: () => ['sales', 'payment-terms'] as const,
  depositAccounts: () => ['sales', 'deposit-accounts'] as const,
  tags: () => ['sales', 'tags'] as const,
  customerSearch: (search: string) => ['sales', 'customer-search', search] as const,
  customerSearchInfinite: (search: string) =>
    ['sales', 'customer-search-infinite', search] as const,
  customer: (id: string) => ['sales', 'customer', id] as const,
  overpaymentAccount: () => ['sales', 'overpayment-account'] as const,
  receivables: (range: ReceivablesRange) => [...saleKeys.all, 'receivables', range] as const,
  counts: (filters: StatusCountFilters) => [...saleKeys.all, 'counts', filters] as const,
  overview: (params: { startDate?: string; endDate?: string; period?: string }) =>
    [...saleKeys.all, 'overview', params] as const,
  publicInvoice: (token: string) => ['sales', 'public', token] as const,
};

export const useSales = (params: SaleListParams = {}) =>
  useQuery({
    queryKey: saleKeys.list(params),
    queryFn: () => fetchSales(params),
    staleTime: 30_000,
  });

/** The sales overview is cached with the other sales data and refreshes every 30 seconds. */
export const useSalesOverview = (
  params: { startDate?: string; endDate?: string; period?: string } = {}
) =>
  useQuery({
    queryKey: saleKeys.overview(params),
    queryFn: () => fetchSalesOverview(params),
    staleTime: 30_000,
  });

/** The detail response names the customer only; the contact has the email and address. */
const fetchSaleDetailWithContact = async (id: string) => {
  const sale = await fetchSaleDetail(id);
  const customerId = sale.customer?.id;
  const complete = sale.customer?.emails?.some(Boolean) && sale.customer.billingAddress;
  if (!customerId || complete) return sale;
  try {
    const contact = await fetchContact(customerId);
    return withContactDetails(sale, {
      emails: contact.emails ?? [],
      billingAddress: contact.addresses?.billing?.general ?? '',
    });
  } catch {
    return sale;
  }
};

export const useSaleDetail = (id?: string) =>
  useQuery({
    queryKey: saleKeys.detail(id || ''),
    queryFn: () => fetchSaleDetailWithContact(id || ''),
    enabled: Boolean(id),
    staleTime: 30_000,
    retry: retryUnlessNotFound,
  });

/* Form dropdown lookups */
export const usePaymentMethods = () =>
  useQuery({
    queryKey: saleKeys.paymentMethods(),
    queryFn: fetchPaymentMethods,
    staleTime: 5 * 60_000,
  });

const toCustomerSummary = (c: {
  id: string;
  displayName: string;
  emails?: string[];
  addresses?: { billing?: { general?: string | null } } | null;
}): CustomerSummary => ({
  id: c.id,
  name: c.displayName,
  emails: (c.emails ?? []).filter(Boolean),
  billingAddress: c.addresses?.billing?.general || '',
});

export const useSaleProductOptions = () =>
  useQuery({
    queryKey: saleKeys.products(),
    queryFn: async () => {
      const res = await fetchProducts({ page: 1, limit: 100 });
      return res.items.map((p) => ({
        value: p.id,
        code: p.sku || p.externalCode || '',
        price: p.sellingInfo?.unitPrice || 0,
        name: p.name,
        unit: p.unit ?? '',
        taxId: p.sellingInfo?.salesTax ?? '',
      }));
    },
    staleTime: 5 * 60_000,
  });

export const useSaleTaxes = () =>
  useQuery({
    queryKey: saleKeys.taxes(),
    queryFn: fetchTaxes,
    staleTime: 5 * 60_000,
  });

export const useSalePaymentTerms = () =>
  useQuery({
    queryKey: saleKeys.paymentTerms(),
    queryFn: fetchSalePaymentTerms,
    // Never kept: a term deactivated a moment ago must not stay in the dropdown.
    staleTime: 0,
  });

/** Cash and bank accounts only (headers expand to their sub-accounts). */
export const useDepositAccounts = () =>
  useQuery({
    queryKey: saleKeys.depositAccounts(),
    queryFn: async () =>
      depositAccountOptions(
        await getSimpleAccounts({ isBankAndCash: true, excludeClearingAccounts: true })
      ),
    staleTime: 5 * 60_000,
  });

export const useSaleTagOptions = () =>
  useQuery({
    queryKey: saleKeys.tags(),
    queryFn: fetchSaleTags,
    staleTime: 5 * 60_000,
  });

export const useSaleReceivables = (range: ReceivablesRange) =>
  useQuery({
    queryKey: saleKeys.receivables(range),
    queryFn: () => fetchReceivablesSummary(range),
    staleTime: 30_000,
  });

export const useSaleStatusCounts = (filters: StatusCountFilters) =>
  useQuery({
    queryKey: saleKeys.counts(filters),
    queryFn: () => fetchSaleStatusCounts(filters),
    staleTime: 30_000,
  });

export const usePublicInvoice = (token?: string) =>
  useQuery({
    queryKey: saleKeys.publicInvoice(token || ''),
    queryFn: () => fetchPublicInvoice(token || ''),
    enabled: Boolean(token),
    retry: false,
  });

/** The account an overpayment is booked to; only asked for while the payment form needs it. */
export const useOverpaymentAccount = (enabled: boolean) =>
  useQuery({
    queryKey: saleKeys.overpaymentAccount(),
    queryFn: fetchOverpaymentAccount,
    enabled,
    staleTime: 60_000,
  });

export const useSalePayments = (params: SalePaymentListParams) =>
  useQuery({
    queryKey: saleKeys.paymentList(params),
    queryFn: () => fetchSalePayments(params),
    staleTime: 30_000,
  });

/** Customers and units matching what was typed, 20 at a time; with nothing typed, the first 20. */
export const useCustomerSearch = (search: string) =>
  useQuery({
    queryKey: saleKeys.customerSearch(search),
    queryFn: async () => {
      const res = await fetchContacts({
        page: 1,
        limit: 20,
        search,
        contactType: 'Pelanggan,Unit',
      });
      return res.items.map(toCustomerSummary);
    },
    staleTime: 60_000,
    placeholderData: (previous) => previous,
  });

/** Customers and units for the picker, appending 10 more whenever the list reaches its end. */
export const useCustomerSearchInfinite = (search: string) =>
  useInfiniteQuery({
    queryKey: saleKeys.customerSearchInfinite(search),
    queryFn: async ({ pageParam }) => {
      const res = await fetchContacts({
        page: pageParam,
        limit: 10,
        search,
        contactType: 'Pelanggan,Unit',
      });
      return { items: res.items.map(toCustomerSummary), pagination: res.pagination };
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination.page < lastPage.pagination.totalPages
        ? lastPage.pagination.page + 1
        : undefined,
    staleTime: 60_000,
  });

/** One customer by id, for a selection whose name is not in the search results. */
export const useCustomerById = (id: string | null, enabled: boolean) =>
  useQuery({
    queryKey: saleKeys.customer(id ?? ''),
    queryFn: async () => toCustomerSummary(await fetchContact(id as string)),
    enabled: enabled && Boolean(id),
    staleTime: 5 * 60_000,
  });

/** Three figures above the payments list; refreshed with every sales query. */
export const useSalePaymentSummary = (
  params: { startDate?: string; endDate?: string; period?: string } = {}
) =>
  useQuery({
    queryKey: saleKeys.paymentSummary(params),
    queryFn: () => fetchSalePaymentSummary(params),
    staleTime: 30_000,
  });

/** The payments of one invoice, newest first. */
export const useSalePaymentsOfSale = (saleId?: string) =>
  useQuery({
    queryKey: saleKeys.paymentList({ page: 1, limit: 100, sale: saleId }),
    queryFn: () =>
      fetchSalePayments({
        page: 1,
        limit: 100,
        sale: saleId,
        sortBy: 'paymentDate',
        sortOrder: 'desc',
      }),
    enabled: Boolean(saleId),
    staleTime: 30_000,
  });
