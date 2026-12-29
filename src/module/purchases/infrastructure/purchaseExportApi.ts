import { PURCHASE_API } from '@/module/purchases/infrastructure/purchaseEndpoints';
import { http, type QueryValue } from '@/module/purchases/infrastructure/purchaseHttp';

export type PurchaseExportFormat = 'pdf' | 'xlsx' | 'csv';
export type PurchaseListExport =
  | 'requests'
  | 'orders'
  | 'receipts'
  | 'bills'
  | 'paymentRequests'
  | 'payments'
  | 'returns';
export type PurchaseDetailExport =
  | 'request'
  | 'procurement'
  | 'order'
  | 'receipt'
  | 'bill'
  | 'paymentRequest'
  | 'payment'
  | 'return';

const listEndpoints: Record<PurchaseListExport, string> = {
  requests: PURCHASE_API.requestsExport,
  orders: PURCHASE_API.ordersExport,
  receipts: PURCHASE_API.receiptsExport,
  bills: PURCHASE_API.billsExport,
  paymentRequests: PURCHASE_API.paymentRequestsExport,
  payments: PURCHASE_API.paymentsExport,
  returns: PURCHASE_API.returnsExport,
};

const detailEndpoints: Record<PurchaseDetailExport, (id: string) => string> = {
  request: PURCHASE_API.requestExport,
  procurement: PURCHASE_API.procurementExport,
  order: PURCHASE_API.orderExport,
  receipt: PURCHASE_API.receiptExport,
  bill: PURCHASE_API.billExport,
  paymentRequest: PURCHASE_API.paymentRequestExport,
  payment: PURCHASE_API.paymentExport,
  return: PURCHASE_API.returnExport,
};

export const exportPurchaseList = (
  kind: PurchaseListExport,
  format: PurchaseExportFormat,
  params: Record<string, QueryValue>
) => {
  const { page: _page, limit: _limit, ...filters } = params;
  return http.blob(listEndpoints[kind], { ...filters, format });
};

export const exportPurchaseDetail = (
  kind: PurchaseDetailExport,
  id: string,
  format: PurchaseExportFormat
) => http.blob(detailEndpoints[kind](id), { format });
