import apiClient from '@/lib/http/apiClient';

const NO_STORE_REQUEST = {
  adapter: 'fetch',
  fetchOptions: { cache: 'no-store' },
} as const;

type Envelope<T> = { data: T };

/** Count only rows that the API says this user may decide, across all result pages. */
async function countDecidable<T>(
  path: string,
  params: Record<string, string | number | string[]>,
  read: (data: T) => { rows: { canDecide?: boolean }[]; totalPages: number },
  isSuperAdmin = false
): Promise<number> {
  let total = 0;
  for (let page = 1; page <= 100; page += 1) {
    const response = await apiClient.get<Envelope<T>>(path, {
      params: { ...params, page, limit: 100 },
      ...NO_STORE_REQUEST,
    });
    const result = read(response.data.data);
    total += result.rows.filter((row) => isSuperAdmin || row.canDecide === true).length;
    if (page >= result.totalPages || result.rows.length === 0 || total > 99) break;
  }
  return total;
}

type ExpensePage = {
  items?: { id?: string; _id?: string; canDecide?: boolean }[];
  results?: { id?: string; _id?: string; canDecide?: boolean }[];
  totalPages?: number;
  summary?: {
    pendingVerification?: { count?: number };
    pendingApproval?: { count?: number };
    unpaid?: { count?: number };
  };
};
type TransferPage = { results?: { canDecide?: boolean }[]; totalPages?: number };
type OpnamePage = { results?: { canDecide?: boolean }[]; totalPages?: number };
type PurchaseRequestRow = {
  status?: string;
  canDecide?: boolean;
  requestApproval?: { canDecide?: boolean } | null;
  requestApprovalView?: { canDecide?: boolean } | null;
  procurement?: { status?: string } | null;
};
type PurchaseDocumentPage = {
  results?: { status?: string; canDecide?: boolean }[];
  totalPages?: number;
};
type PurchaseRequestPage = { results?: PurchaseRequestRow[]; totalPages?: number };
type BudgetSummary = { year: number; status: string };
type PettyCashPage = { results?: { canDecide?: boolean }[]; totalPages?: number };
type AmountCount = { count?: number };

/** Sales has operational follow-up states rather than an approval chain. */
export const fetchSalesActionCounts = async () => {
  const [invoices, orders, returns] = await Promise.all([
    apiClient.get<Envelope<{ pagination?: { total?: number } }>>('/v1/sales', {
      params: { paymentStatus: 'UNPAID,OVERDUE', page: 1, limit: 1 },
      ...NO_STORE_REQUEST,
    }),
    apiClient.get<Envelope<{ summary?: { ready?: AmountCount; partial?: AmountCount } }>>(
      '/v1/sale-orders',
      { params: { page: 1, limit: 1 }, ...NO_STORE_REQUEST }
    ),
    apiClient.get<Envelope<{ summary?: { waiting?: AmountCount; credit?: AmountCount } }>>(
      '/v1/sale-returns',
      { params: { page: 1, limit: 1 }, ...NO_STORE_REQUEST }
    ),
  ]);

  let quotes = 0;
  for (let page = 1; page <= 100; page += 1) {
    const response = await apiClient.get<
      Envelope<{ results?: { status?: string; order?: unknown }[]; totalPages?: number }>
    >('/v1/sale-quotes', {
      params: { tab: 'accepted', page, limit: 100 },
      ...NO_STORE_REQUEST,
    });
    const { results = [], totalPages = 1 } = response.data.data;
    quotes += results.filter((quote) => quote.status === 'ACCEPTED' && !quote.order).length;
    if (page >= totalPages || results.length === 0 || quotes > 99) break;
  }

  return {
    invoices: invoices.data.data.pagination?.total ?? 0,
    quotes,
    orders:
      (orders.data.data.summary?.ready?.count ?? 0) +
      (orders.data.data.summary?.partial?.count ?? 0),
    returns:
      (returns.data.data.summary?.waiting?.count ?? 0) +
      (returns.data.data.summary?.credit?.count ?? 0),
  };
};

export const fetchPurchaseOperationalCounts = async () => {
  const [bills, paymentRequests] = await Promise.all([
    apiClient.get<Envelope<{ summary?: { unpaid?: number } }>>('/v1/purchase-bills', {
      params: { page: 1, limit: 1 },
      ...NO_STORE_REQUEST,
    }),
    apiClient.get<Envelope<{ summary?: { waitingVoucher?: number; waitingPayment?: number } }>>(
      '/v1/purchase-payment-requests',
      {
        params: { page: 1, limit: 1 },
        ...NO_STORE_REQUEST,
      }
    ),
  ]);
  return {
    bills: bills.data.data.summary?.unpaid ?? 0,
    payments:
      (paymentRequests.data.data.summary?.waitingVoucher ?? 0) +
      (paymentRequests.data.data.summary?.waitingPayment ?? 0),
  };
};

export const fetchExpenseApprovalCount = async (isSuperAdmin = false): Promise<number> => {
  const path = '/v1/purchase-bills/expenses';
  if (isSuperAdmin) {
    const response = await apiClient.get<Envelope<ExpensePage>>(path, {
      params: { page: 1, limit: 1 },
      ...NO_STORE_REQUEST,
    });
    const { summary } = response.data.data;
    if (summary) {
      return (
        (summary.pendingVerification?.count ?? 0) +
        (summary.pendingApproval?.count ?? 0) +
        (summary.unpaid?.count ?? 0)
      );
    }
    const statuses = ['PENDING_APPROVAL', 'UNPAID', 'PARTIAL'];
    const counts = await Promise.all(
      statuses.map(async (status) => {
        const page = await apiClient.get<Envelope<ExpensePage & { totalResults?: number }>>(path, {
          params: { status, page: 1, limit: 1 },
          ...NO_STORE_REQUEST,
        });
        return (
          page.data.data.totalResults ??
          page.data.data.results?.length ??
          page.data.data.items?.length ??
          0
        );
      })
    );
    return counts.reduce((total, count) => total + count, 0);
  }
  let total = 0;
  for (let page = 1; page <= 100; page += 1) {
    const response = await apiClient.get<Envelope<ExpensePage>>(path, {
      params: { status: 'PENDING_APPROVAL', page, limit: 100 },
      ...NO_STORE_REQUEST,
    });
    const result = response.data.data;
    const rows = result.items ?? result.results ?? [];
    const decisions = await Promise.all(
      rows.map(async (row) => {
        if (row.canDecide === true) return true;
        const id = row.id ?? row._id;
        if (!id) return false;
        const detail = await apiClient.get<Envelope<{ canDecide?: boolean }>>(
          `${path}/${id}`,
          NO_STORE_REQUEST
        );
        return detail.data.data.canDecide === true;
      })
    );
    total += decisions.filter(Boolean).length;
    if (page >= (result.totalPages ?? 1) || rows.length === 0 || total > 99) break;
  }
  return total;
};

export const fetchTransferApprovalCount = (isSuperAdmin = false) =>
  countDecidable<TransferPage>(
    '/v1/stock/transfers',
    { status: 'PENDING_APPROVAL' },
    (data) => ({
      rows: data.results ?? [],
      totalPages: data.totalPages ?? 1,
    }),
    isSuperAdmin
  );

export const fetchBudgetApprovalCount = async (isSuperAdmin = false): Promise<number> => {
  const list = await apiClient.get<Envelope<BudgetSummary[]>>('/v1/budgets', NO_STORE_REQUEST);
  const pending = list.data.data.filter((budget) => budget.status === 'PENDING_APPROVAL');
  if (isSuperAdmin) return pending.length;
  const details = await Promise.all(
    pending.map(async (budget) => {
      const response = await apiClient.get<Envelope<{ canDecide?: boolean }>>(
        `/v1/budgets/${budget.year}`,
        NO_STORE_REQUEST
      );
      return response.data.data.canDecide === true;
    })
  );
  return details.filter(Boolean).length;
};

export const fetchOpnameApprovalCount = (isSuperAdmin = false) =>
  countDecidable<OpnamePage>(
    '/v1/stock/opnames',
    { status: 'pending_approval' },
    (data) => ({
      rows: data.results ?? [],
      totalPages: data.totalPages ?? 1,
    }),
    isSuperAdmin
  );

export const fetchPurchaseRequestApprovalCount = (isSuperAdmin = false) =>
  countDecidable<PurchaseRequestPage>(
    '/v1/purchase-requests',
    { status: ['SUBMITTED', 'IN_PROCUREMENT'] },
    (data) => ({
      rows: (data.results ?? []).map((request) => ({
        canDecide:
          (request.status === 'SUBMITTED' &&
            (isSuperAdmin ||
              request.requestApprovalView?.canDecide === true ||
              request.requestApproval?.canDecide === true)) ||
          (request.status === 'IN_PROCUREMENT' &&
            request.procurement?.status === 'SUBMITTED' &&
            (isSuperAdmin || request.canDecide === true)),
      })),
      totalPages: data.totalPages ?? 1,
    })
  );

export const fetchPurchaseOrderApprovalCount = (isSuperAdmin = false) =>
  countDecidable<PurchaseDocumentPage>(
    '/v1/purchase-orders',
    { status: 'PENDING_APPROVAL' },
    (data) => ({
      rows: (data.results ?? []).map((order) => ({
        canDecide:
          order.status === 'PENDING_APPROVAL' && (isSuperAdmin || order.canDecide === true),
      })),
      totalPages: data.totalPages ?? 1,
    })
  );

export const fetchPurchasePriceChangeApprovalCount = (isSuperAdmin = false) =>
  countDecidable<PurchaseDocumentPage>(
    '/v1/purchase-orders/price-changes',
    { status: 'PENDING_APPROVAL' },
    (data) => ({
      rows: (data.results ?? []).map((change) => ({
        canDecide:
          change.status === 'PENDING_APPROVAL' && (isSuperAdmin || change.canDecide === true),
      })),
      totalPages: data.totalPages ?? 1,
    })
  );

export const fetchPurchaseReceiptApprovalCount = (isSuperAdmin = false) =>
  countDecidable<PurchaseDocumentPage>(
    '/v1/goods-receipts',
    { status: 'PENDING_APPROVAL' },
    (data) => ({
      rows: (data.results ?? []).map((receipt) => ({
        canDecide:
          receipt.status === 'PENDING_APPROVAL' && (isSuperAdmin || receipt.canDecide === true),
      })),
      totalPages: data.totalPages ?? 1,
    })
  );

export const fetchPurchasePaymentApprovalCount = (isSuperAdmin = false) =>
  countDecidable<PurchaseDocumentPage>(
    '/v1/purchase-payment-requests',
    { status: 'PENDING_APPROVAL' },
    (data) => ({
      rows: (data.results ?? []).map((payment) => ({
        canDecide:
          payment.status === 'PENDING_APPROVAL' && (isSuperAdmin || payment.canDecide === true),
      })),
      totalPages: data.totalPages ?? 1,
    })
  );

export const fetchPettyCashApprovalCount = async (isSuperAdmin = false): Promise<number> => {
  const counts = await Promise.all([
    countDecidable<PettyCashPage>(
      '/v1/petty-cash/counts',
      { status: 'SUBMITTED' },
      (data) => ({
        rows: data.results ?? [],
        totalPages: data.totalPages ?? 1,
      }),
      isSuperAdmin
    ),
    countDecidable<PettyCashPage>(
      '/v1/petty-cash/reimbursements',
      { status: 'SUBMITTED' },
      (data) => ({ rows: data.results ?? [], totalPages: data.totalPages ?? 1 }),
      isSuperAdmin
    ),
    countDecidable<PettyCashPage>(
      '/v1/petty-cash/vouchers',
      { status: 'PENDING_APPROVAL' },
      (data) => ({ rows: data.results ?? [], totalPages: data.totalPages ?? 1 }),
      isSuperAdmin
    ),
    countDecidable<PettyCashPage>(
      '/v1/petty-cash/advances',
      { status: 'PENDING_APPROVAL' },
      (data) => ({ rows: data.results ?? [], totalPages: data.totalPages ?? 1 }),
      isSuperAdmin
    ),
  ]);
  return counts.reduce((total, count) => total + count, 0);
};
