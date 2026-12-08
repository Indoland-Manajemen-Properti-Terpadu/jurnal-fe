import type { RouteObject } from 'react-router-dom';
import {
  BillDetailPage,
  BillFormPage,
  OrderDetailPage,
  PayablesReportPage,
  PaymentDetailPage,
  PaymentFormPage,
  PaymentRequestDetailPage,
  PaymentRequestFormPage,
  PurchaseListPage,
  PriceChangeApprovalsPage,
  PurchasesPage,
  ReceiptDetailPage,
  ReceiptFormPage,
  RequestDetailPage,
  RequestFormPage,
  ReturnDetailPage,
  ReturnFormPage,
} from '@/module/purchases';
import PurchaseSignaturePage from '@/module/purchases/presentation/pages/PurchaseSignaturePage';
import { routes } from '../routes';

const { purchases } = routes;

export const purchasesRoutes: RouteObject[] = [
  { path: purchases.signatureVerify, element: <PurchaseSignaturePage /> },
  { path: purchases.main, element: <PurchasesPage /> },
  { path: purchases.requests, element: <PurchaseListPage tab="requests" /> },
  { path: purchases.orders, element: <PurchaseListPage tab="orders" /> },
  { path: purchases.priceChanges, element: <PriceChangeApprovalsPage /> },
  { path: purchases.receipts, element: <PurchaseListPage tab="receipts" /> },
  { path: purchases.bills, element: <PurchaseListPage tab="bills" /> },
  { path: purchases.payments, element: <PurchaseListPage tab="payments" /> },
  { path: purchases.returns, element: <PurchaseListPage tab="returns" /> },
  { path: purchases.payables, element: <PayablesReportPage /> },
  { path: purchases.requestAdd, element: <RequestFormPage /> },
  { path: purchases.requestDetail, element: <RequestDetailPage /> },
  { path: purchases.requestEdit, element: <RequestFormPage /> },
  { path: purchases.orderDetail, element: <OrderDetailPage /> },
  { path: purchases.receiptAdd, element: <ReceiptFormPage /> },
  { path: purchases.receiptDetail, element: <ReceiptDetailPage /> },
  { path: purchases.billAdd, element: <BillFormPage /> },
  { path: purchases.billDetail, element: <BillDetailPage /> },
  { path: purchases.billEdit, element: <BillFormPage /> },
  { path: purchases.paymentRequestAdd, element: <PaymentRequestFormPage /> },
  { path: purchases.paymentRequestDetail, element: <PaymentRequestDetailPage /> },
  { path: purchases.paymentRequestEdit, element: <PaymentRequestFormPage /> },
  { path: purchases.paymentAdd, element: <PaymentFormPage /> },
  { path: purchases.paymentDetail, element: <PaymentDetailPage /> },
  { path: purchases.returnAdd, element: <ReturnFormPage /> },
  { path: purchases.returnDetail, element: <ReturnDetailPage /> },
  { path: purchases.returnEdit, element: <ReturnFormPage /> },
];
