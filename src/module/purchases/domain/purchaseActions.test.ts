import type { PaymentVoucher, PurchaseBill } from './purchaseDocuments';
import { billActions, voucherActions } from './purchaseActions';

const voucher = (status: PaymentVoucher['status'], kind: 'DP' | 'SETTLEMENT') =>
  ({ status, items: [{ kind }] }) as unknown as PaymentVoucher;

describe('voucherActions', () => {
  it('does not offer to void a paid voucher that contains a DP', () => {
    expect(voucherActions(voucher('PAID', 'DP')).void).toBe(false);
  });

  it('keeps the current void options for unpaid DP and paid settlement vouchers', () => {
    expect(voucherActions(voucher('DRAFT', 'DP')).void).toBe(true);
    expect(voucherActions(voucher('PAID', 'SETTLEMENT')).void).toBe(true);
  });
});

describe('billActions', () => {
  const bill = {
    status: 'VERIFIED',
    paidAmount: 0,
    returnedAmount: 0,
    creditAppliedAmount: 0,
    heldAmount: 0,
    requestableAmount: 100,
    remainingAmount: 100,
  } as PurchaseBill;

  it('does not offer a return for an advance invoice', () => {
    expect(billActions(bill, true).createReturn).toBe(false);
    expect(billActions(bill).createReturn).toBe(true);
  });
});
