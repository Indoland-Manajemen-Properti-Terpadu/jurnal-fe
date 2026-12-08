import { PURCHASE_API } from './purchaseEndpoints';

describe('purchase advance cancellation endpoint', () => {
  it('addresses cancellation of the PO/SPK advance', () => {
    expect(PURCHASE_API.orderAdvanceCancel('order-1')).toBe(
      '/v1/purchase-orders/order-1/advance/cancel'
    );
  });

  it('addresses approval and rejection of the PO/SPK advance cancellation request', () => {
    expect(PURCHASE_API.orderAdvanceCancelApprove('order-1')).toBe(
      '/v1/purchase-orders/order-1/advance/cancel/approve'
    );
    expect(PURCHASE_API.orderAdvanceCancelReject('order-1')).toBe(
      '/v1/purchase-orders/order-1/advance/cancel/reject'
    );
  });

  it('keeps the request-specific cancellation route for request-mode advances', () => {
    expect(PURCHASE_API.orderAdvanceRequestCancel('order-1', 'request-1')).toBe(
      '/v1/purchase-orders/order-1/advances/request-1/cancel'
    );
  });
});

describe('purchase document PDF endpoints', () => {
  it('addresses the documented print routes for each purchasing document', () => {
    expect(PURCHASE_API.requestPrint('pr-1')).toBe('/v1/purchase-requests/pr-1/print');
    expect(PURCHASE_API.requestProcurementPrint('pr-1')).toBe(
      '/v1/purchase-requests/pr-1/procurement/print'
    );
    expect(PURCHASE_API.receiptPrint('gr-1')).toBe('/v1/goods-receipts/gr-1/print');
    expect(PURCHASE_API.billPrint('bill-1')).toBe('/v1/purchase-bills/bill-1/print');
    expect(PURCHASE_API.paymentRequestPrint('request-1')).toBe(
      '/v1/purchase-payment-requests/request-1/print'
    );
  });
});
