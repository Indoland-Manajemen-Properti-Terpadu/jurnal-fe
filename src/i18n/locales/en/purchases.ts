import { purchasesBills } from './purchasesBills';
import { purchasesCommon } from './purchasesCommon';
import { purchasesHub } from './purchasesHub';
import { purchasesOrders } from './purchasesOrders';
import { purchasesPaymentRequests } from './purchasesPaymentRequests';
import { purchasesPayments } from './purchasesPayments';
import { purchasesProcurement } from './purchasesProcurement';
import { purchasesReceipts } from './purchasesReceipts';
import { purchasesReports } from './purchasesReports';
import { purchasesRequests } from './purchasesRequests';
import { purchasesReturns } from './purchasesReturns';

export const purchases = {
  exportMenu: {
    label: 'Export',
    procurement: 'Procurement',
    pdf: 'PDF document (.pdf)',
    xlsx: 'Excel spreadsheet (.xlsx)',
    csv: 'CSV data (.csv)',
    count: 'Export {count} filtered documents',
    failed: 'The document could not be exported. Please try again.',
  },
  signature: {
    title: 'Signature verification',
    verified: 'Signature verified',
    verifiedHint: 'This action is recorded in the ProApps purchasing system.',
    number: 'Document number',
    action: 'Action',
    name: 'Name',
    role: 'Role',
    at: 'Time (WIB)',
    source: 'This information comes from the purchase document approval record.',
    notFound: 'Invalid verification link',
    notFoundHint: 'Check the QR code on the document you received.',
    error: 'Verification is unavailable',
    errorHint: 'The signature details could not be loaded. Try again.',
  },
  ...purchasesCommon,
  hub: purchasesHub,
  requests: purchasesRequests,
  procurement: purchasesProcurement,
  orders: purchasesOrders,
  receipts: purchasesReceipts,
  bills: purchasesBills,
  paymentRequests: purchasesPaymentRequests,
  payments: purchasesPayments,
  returns: purchasesReturns,
  reports: purchasesReports,
};
