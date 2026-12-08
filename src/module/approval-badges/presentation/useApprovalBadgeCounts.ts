import { useQuery } from '@tanstack/react-query';
import { useAuthQueryScope } from '@/lib/http/useAuthQueryScope';
import {
  fetchBudgetApprovalCount,
  fetchExpenseApprovalCount,
  fetchOpnameApprovalCount,
  fetchPettyCashApprovalCount,
  fetchPurchaseOrderApprovalCount,
  fetchPurchaseOperationalCounts,
  fetchPurchasePriceChangeApprovalCount,
  fetchPurchasePaymentApprovalCount,
  fetchPurchaseReceiptApprovalCount,
  fetchPurchaseRequestApprovalCount,
  fetchSalesActionCounts,
  fetchTransferApprovalCount,
} from '../infrastructure/approvalCountsApi';

const REFRESH_MS = 30_000;

export function useApprovalBadgeCounts(
  canRead: ((menuId: string) => boolean) | null,
  canApproveOpname: boolean,
  isSuperAdmin: boolean
) {
  const subject = useAuthQueryScope();
  const sales = useQuery({
    queryKey: ['approval-badges', subject, 'sales-actions', isSuperAdmin],
    queryFn: fetchSalesActionCounts,
    enabled: isSuperAdmin && Boolean(canRead?.('JP-SALES')),
    retry: false,
    refetchInterval: REFRESH_MS,
  });
  const purchaseOperations = useQuery({
    queryKey: ['approval-badges', subject, 'purchase-actions', isSuperAdmin],
    queryFn: fetchPurchaseOperationalCounts,
    enabled: isSuperAdmin && Boolean(canRead?.('JP-PURCH')),
    retry: false,
    refetchInterval: REFRESH_MS,
  });
  const expenses = useQuery({
    queryKey: ['approval-badges', subject, 'expenses', isSuperAdmin],
    queryFn: () => fetchExpenseApprovalCount(isSuperAdmin),
    enabled: Boolean(canRead?.('JP-EXP') || canRead?.('JP-EXP-APR')),
    retry: false,
    refetchInterval: REFRESH_MS,
  });
  const budget = useQuery({
    queryKey: ['approval-badges', subject, 'budget', isSuperAdmin],
    queryFn: () => fetchBudgetApprovalCount(isSuperAdmin),
    enabled: Boolean(canRead?.('JP-BUDGET')),
    retry: false,
    refetchInterval: REFRESH_MS,
  });
  const transfers = useQuery({
    queryKey: ['approval-badges', subject, 'transfers', isSuperAdmin],
    queryFn: () => fetchTransferApprovalCount(isSuperAdmin),
    enabled: Boolean(canRead?.('JP-STOCK-TRF-APR')),
    retry: false,
    refetchInterval: REFRESH_MS,
  });
  const opname = useQuery({
    queryKey: ['approval-badges', subject, 'opname', isSuperAdmin],
    queryFn: () => fetchOpnameApprovalCount(isSuperAdmin),
    enabled: canApproveOpname,
    retry: false,
    refetchInterval: REFRESH_MS,
  });
  const purchaseRequests = useQuery({
    queryKey: ['approval-badges', subject, 'purchase-requests', isSuperAdmin],
    queryFn: () => fetchPurchaseRequestApprovalCount(isSuperAdmin),
    enabled: Boolean(
      canRead?.('JP-PURCH-FPPBJ') ||
      canRead?.('JP-PURCH-FPPBJ-VER') ||
      canRead?.('JP-PURCH-APR-PROC')
    ),
    retry: false,
    refetchInterval: REFRESH_MS,
  });
  const purchaseOrders = useQuery({
    queryKey: ['approval-badges', subject, 'purchase-orders', isSuperAdmin],
    queryFn: () => fetchPurchaseOrderApprovalCount(isSuperAdmin),
    enabled: Boolean(canRead?.('JP-PURCH')),
    retry: false,
    refetchInterval: REFRESH_MS,
  });
  const purchasePriceChanges = useQuery({
    queryKey: ['approval-badges', subject, 'purchase-price-changes', isSuperAdmin],
    queryFn: () => fetchPurchasePriceChangeApprovalCount(isSuperAdmin),
    enabled: Boolean(canRead?.('JP-PURCH') || canRead?.('JP-PURCH-APR-PRICE')),
    retry: false,
    refetchInterval: REFRESH_MS,
  });
  const purchaseReceipts = useQuery({
    queryKey: ['approval-badges', subject, 'purchase-receipts', isSuperAdmin],
    queryFn: () => fetchPurchaseReceiptApprovalCount(isSuperAdmin),
    enabled: Boolean(canRead?.('JP-PURCH-RCV') || canRead?.('JP-PURCH-APR-BAPP')),
    retry: false,
    refetchInterval: REFRESH_MS,
  });
  const purchasePayments = useQuery({
    queryKey: ['approval-badges', subject, 'purchase-payments', isSuperAdmin],
    queryFn: () => fetchPurchasePaymentApprovalCount(isSuperAdmin),
    enabled: Boolean(canRead?.('JP-PURCH-PAYREQ') || canRead?.('JP-PURCH-APR-PAY')),
    retry: false,
    refetchInterval: REFRESH_MS,
  });
  const pettyCashApprovals = useQuery({
    queryKey: ['approval-badges', subject, 'petty-cash', isSuperAdmin],
    queryFn: () => fetchPettyCashApprovalCount(isSuperAdmin),
    enabled: Boolean(
      ['JP-PC-APR-CNT', 'JP-PC-APR-RMB', 'JP-PC-APR-VCH', 'JP-PC-APR-ADV'].some((menuId) =>
        canRead?.(menuId)
      )
    ),
    retry: false,
    refetchInterval: REFRESH_MS,
  });
  return {
    sales: sales.data ?? { invoices: 0, quotes: 0, orders: 0, returns: 0 },
    expenses: expenses.data ?? 0,
    budget: budget.data ?? 0,
    transfers: transfers.data ?? 0,
    opname: opname.data ?? 0,
    purchaseRequests: purchaseRequests.data ?? 0,
    purchaseOrders: (purchaseOrders.data ?? 0) + (purchasePriceChanges.data ?? 0),
    purchaseReceipts: purchaseReceipts.data ?? 0,
    purchaseBills: purchaseOperations.data?.bills ?? 0,
    purchasePayments: (purchasePayments.data ?? 0) + (purchaseOperations.data?.payments ?? 0),
    pettyCash: pettyCashApprovals.data ?? 0,
  };
}
