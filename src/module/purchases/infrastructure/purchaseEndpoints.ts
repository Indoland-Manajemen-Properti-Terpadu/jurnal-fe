const PR = '/v1/purchase-requests';
const PO = '/v1/purchase-orders';
const GR = '/v1/goods-receipts';
const BILL = '/v1/purchase-bills';
const PAY = '/v1/purchase-payments';
const PAYREQ = '/v1/purchase-payment-requests';
const RET = '/v1/purchase-returns';

const ACTIVITY_BASE = { request: PR, receipt: GR, paymentRequest: PAYREQ } as const;

export const PURCHASE_API = {
  activity: (kind: keyof typeof ACTIVITY_BASE, id: string) =>
    `${ACTIVITY_BASE[kind]}/${id}/activity`,
  requests: PR,
  requestsExport: `${PR}/export`,
  requestExport: (id: string) => `${PR}/${id}/export`,
  procurementExport: (id: string) => `${PR}/${id}/procurement/export`,
  requestImportTemplate: `${PR}/import/template`,
  requestImportPreview: `${PR}/import`,
  requestImportCommit: `${PR}/commit/import`,
  request: (id: string) => `${PR}/${id}`,
  requestAction: (id: string, action: string) => `${PR}/${id}/${action}`,
  requestProcurement: (id: string) => `${PR}/${id}/procurement`,
  requestPrint: (id: string) => `${PR}/${id}/print`,
  requestProcurementPrint: (id: string) => `${PR}/${id}/procurement/print`,
  requestProcurementAction: (id: string, action: string) => `${PR}/${id}/procurement/${action}`,
  requestAttachments: (id: string) => `${PR}/${id}/attachments`,

  orders: PO,
  ordersExport: `${PO}/export`,
  orderExport: (id: string) => `${PO}/${id}/export`,
  order: (id: string) => `${PO}/${id}`,
  orderAction: (id: string, action: string) => `${PO}/${id}/${action}`,
  orderAdvanceCancel: (orderId: string) => `${PO}/${orderId}/advance/cancel`,
  orderAdvanceCancelApprove: (orderId: string) => `${PO}/${orderId}/advance/cancel/approve`,
  orderAdvanceCancelReject: (orderId: string) => `${PO}/${orderId}/advance/cancel/reject`,
  orderAdvanceRequestCancel: (orderId: string, requestId: string) =>
    `${PO}/${orderId}/advances/${requestId}/cancel`,
  orderPrint: (id: string) => `${PO}/${id}/print`,
  orderAttachments: (id: string) => `${PO}/${id}/attachments`,
  priceChanges: `${PO}/price-changes`,
  priceChangesForOrder: (id: string) => `${PO}/${id}/price-changes`,
  priceChange: (id: string) => `${PO}/price-changes/${id}`,
  priceChangeAction: (id: string, action: 'approve' | 'reject') =>
    `${PO}/price-changes/${id}/${action}`,

  receipts: GR,
  receiptsExport: `${GR}/export`,
  receiptExport: (id: string) => `${GR}/${id}/export`,
  receipt: (id: string) => `${GR}/${id}`,
  receiptPrint: (id: string) => `${GR}/${id}/print`,
  receiptVoid: (id: string) => `${GR}/${id}/void`,
  receiptAttachments: (id: string) => `${GR}/${id}/attachments`,

  bills: BILL,
  billsExport: `${BILL}/export`,
  billExport: (id: string) => `${BILL}/${id}/export`,
  bill: (id: string) => `${BILL}/${id}`,
  billPrint: (id: string) => `${BILL}/${id}/print`,
  billAction: (id: string, action: string) => `${BILL}/${id}/${action}`,
  billAttachments: (id: string) => `${BILL}/${id}/attachments`,
  billCreditApplications: (id: string) => `${BILL}/${id}/credit-applications`,
  billCreditApplicationVoid: (id: string, applicationId: string) =>
    `${BILL}/${id}/credit-applications/${applicationId}/void`,
  billSources: `${BILL}/sources`,
  billPreview: `${BILL}/preview`,
  vendorCredits: `${BILL}/vendor-credits`,
  payablesBySupplier: `${BILL}/payables/by-supplier`,
  payablesExport: `${BILL}/payables/by-supplier/export`,
  retention: `${BILL}/retention`,
  retentionTasks: `${BILL}/retention/tasks`,
  retentionReleases: `${BILL}/retention-releases`,
  retentionReleasePreview: `${BILL}/retention-releases/preview`,

  paymentRequests: PAYREQ,
  paymentRequestsExport: `${PAYREQ}/export`,
  paymentRequestExport: (id: string) => `${PAYREQ}/${id}/export`,
  paymentRequest: (id: string) => `${PAYREQ}/${id}`,
  paymentRequestPrint: (id: string) => `${PAYREQ}/${id}/print`,
  paymentRequestAction: (id: string, action: string) => `${PAYREQ}/${id}/${action}`,
  paymentRequestAttachments: (id: string) => `${PAYREQ}/${id}/attachments`,
  paymentRequestVendorOptions: `${PAYREQ}/vendor-options`,
  paymentRequestFundingOptions: `${PAYREQ}/funding-options`,

  payments: PAY,
  paymentsExport: `${PAY}/export`,
  paymentExport: (id: string) => `${PAY}/${id}/export`,
  paymentsByVendor: `${PAY}/by-vendor`,
  payment: (id: string) => `${PAY}/${id}`,
  paymentAction: (id: string, action: string) => `${PAY}/${id}/${action}`,
  paymentPrint: (id: string) => `${PAY}/${id}/print`,
  paymentAttachments: (id: string) => `${PAY}/${id}/attachments`,

  returns: RET,
  returnsExport: `${RET}/export`,
  return: (id: string) => `${RET}/${id}`,
  returnExport: (id: string) => `${RET}/${id}/export`,
  returnAction: (id: string, action: string) => `${RET}/${id}/${action}`,
  returnAttachments: (id: string) => `${RET}/${id}/attachments`,

  contacts: '/v1/contacts',
  departments: '/v1/departments',
  units: '/v1/units',
  warehouses: '/v1/warehouses',
  warehouseOptions: '/v1/warehouses/options',
  tags: '/v1/tags',
  products: '/v1/products',
  taxes: '/v1/taxes',
  paymentMethods: '/v1/payment-methods',
  paymentTerms: '/v1/payment-terms',
  myPermissions: '/v1/users/me/permissions',
  generalSettings: '/v1/settings/general-settings',
} as const;
