import {
  advanceStepProgress,
  canCancelAdvanceRequest,
  canCancelOrderAdvance,
  canRequestAdvancePayment,
  receiptBlockReason,
} from './orderAdvance';
import { orderActions } from './purchaseActions';
import type { OrderAdvanceState, PurchaseOrder } from './purchaseDocuments';

const state = (overrides: Partial<OrderAdvanceState> = {}): OrderAdvanceState => ({
  mode: 'BILL',
  amount: 100,
  paidAmount: 0,
  billed: false,
  paid: false,
  postedAmount: 0,
  recognizedAmount: 0,
  heldAmount: 0,
  step: 'CREATE_BILL',
  stepLabel: 'Catat faktur DP',
  canCreateBill: true,
  receiptAllowed: true,
  receiptBlockReason: null,
  bills: [],
  paymentRequests: [],
  paymentVouchers: [],
  ...overrides,
});

const order = (advanceState: OrderAdvanceState | null, overrides = {}) =>
  ({
    status: 'SENT',
    withReceipt: true,
    billedAmount: 0,
    payableAmount: 100,
    advance: { available: 50 },
    advanceState,
    items: [{ receivedQty: 0, billedQty: 0 }],
    ...overrides,
  }) as unknown as PurchaseOrder;

describe('receiptBlockReason', () => {
  it('is empty for an order without an advance, and when receiving is allowed', () => {
    expect(receiptBlockReason(order(null))).toBeNull();
    expect(receiptBlockReason(order(state()))).toBeNull();
  });

  it("gives the service's reason while the advance blocks the receipt", () => {
    const blocked = state({ receiptAllowed: false, receiptBlockReason: 'Bayar DP dulu' });

    expect(receiptBlockReason(order(blocked))).toBe('Bayar DP dulu');
  });

  it('still blocks, with no words, when the service gives no reason', () => {
    expect(receiptBlockReason(order(state({ receiptAllowed: false })))).toBe('');
  });
});

describe('advanceStepProgress', () => {
  it('numbers the steps of the bill route, and marks the last one done', () => {
    expect(advanceStepProgress('BILL', 'CREATE_BILL')).toEqual({ index: 0, total: 7, done: false });
    expect(advanceStepProgress('BILL', 'PAY_VOUCHER')).toEqual({ index: 5, total: 7, done: false });
    expect(advanceStepProgress('BILL', 'PAID')).toEqual({ index: 6, total: 7, done: true });
  });

  it('has no bill step on the request route', () => {
    expect(advanceStepProgress('REQUEST', 'CREATE_REQUEST')).toEqual({
      index: 0,
      total: 5,
      done: false,
    });
  });
});

describe('canCancelAdvanceRequest', () => {
  const request = (status: string) => ({ id: 'request-1', number: 'PR/1', status });

  it('allows an unpaid request-only advance when the order has no bill history', () => {
    expect(canCancelAdvanceRequest(state({ mode: 'REQUEST' }), request('PROCESSED'))).toBe(true);
  });

  it('does not allow cancellation for another advance mode or a settled request', () => {
    expect(canCancelAdvanceRequest(state({ mode: 'BILL' }), request('APPROVED'))).toBe(false);
    expect(
      canCancelAdvanceRequest(state({ mode: 'REQUEST', paid: true }), request('APPROVED'))
    ).toBe(false);
    expect(canCancelAdvanceRequest(state({ mode: 'REQUEST' }), request('PAID'))).toBe(false);
    expect(canCancelAdvanceRequest(state({ mode: 'REQUEST' }), request('CANCELLED'))).toBe(false);
  });

  it('ignores the default billed flag when a request-only advance has no bill history', () => {
    expect(
      canCancelAdvanceRequest(state({ mode: 'REQUEST', billed: true }), request('DRAFT'))
    ).toBe(true);
  });

  it('does not allow cancellation when the advance has any bill reference', () => {
    expect(
      canCancelAdvanceRequest(
        state({ mode: 'REQUEST', bills: [{ id: 'bill-1', number: 'B/1', status: 'VOID' }] }),
        request('APPROVED')
      )
    ).toBe(false);
  });
});

describe('canCancelOrderAdvance', () => {
  it('allows a bill-route advance with no invoice or only voided invoices', () => {
    expect(canCancelOrderAdvance(state({ mode: 'BILL' }))).toBe(true);
    expect(
      canCancelOrderAdvance(
        state({ mode: 'BILL', bills: [{ id: 'bill-1', number: 'B/1', status: 'VOID' }] })
      )
    ).toBe(true);
  });

  it('requires every advance invoice to be void before cancellation', () => {
    expect(
      canCancelOrderAdvance(
        state({ mode: 'BILL', bills: [{ id: 'bill-1', number: 'B/1', status: 'VERIFIED' }] })
      )
    ).toBe(false);
    expect(
      canCancelOrderAdvance(
        state({
          mode: 'BILL',
          bills: [
            { id: 'bill-1', number: 'B/1', status: 'VOID' },
            { id: 'bill-2', number: 'B/2', status: 'DRAFT' },
          ],
        })
      )
    ).toBe(false);
    expect(canCancelOrderAdvance(state({ mode: 'REQUEST' }))).toBe(false);
  });
});

describe('canRequestAdvancePayment', () => {
  const candidate = (overrides: Partial<PurchaseOrder> = {}) =>
    ({
      advance: { amount: 100, requested: 0, paid: 0, used: 0, available: 100 },
      advanceState: state({ mode: 'REQUEST' }),
      ...overrides,
    }) as PurchaseOrder;

  it('requires a request-route advance with an unpaid available balance', () => {
    expect(canRequestAdvancePayment(candidate())).toBe(true);
    expect(canRequestAdvancePayment(candidate({ advanceState: state({ mode: 'BILL' }) }))).toBe(
      false
    );
    expect(
      canRequestAdvancePayment(candidate({ advanceState: state({ mode: 'REQUEST', paid: true }) }))
    ).toBe(false);
    expect(canRequestAdvancePayment(candidate({ advanceState: null }))).toBe(false);
    expect(
      canRequestAdvancePayment(
        candidate({ advance: { amount: 100, requested: 100, paid: 100, used: 0, available: 0 } })
      )
    ).toBe(false);
  });
});

describe('orderActions with an advance state', () => {
  it('hides "Ajukan DP" when the advance goes through a bill', () => {
    expect(orderActions(order(state({ mode: 'BILL' }))).requestAdvance).toBe(false);
  });

  it('keeps "Ajukan DP" when the advance goes through a payment request', () => {
    expect(orderActions(order(state({ mode: 'REQUEST' }))).requestAdvance).toBe(true);
  });

  it("keeps today's behaviour for an order with no advance state", () => {
    expect(orderActions(order(null)).requestAdvance).toBe(true);
  });
});
