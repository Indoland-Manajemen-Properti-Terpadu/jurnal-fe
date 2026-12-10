import type { PaymentVoucher, PurchaseBill } from './purchaseDocuments';
import { billActions, voucherActions } from './purchaseActions';

const voucher = (status: PaymentVoucher['status'], kind: 'DP' | 'SETTLEMENT') =>
  ({
    status,
    approvalRequired: false,
    approval: { canDecide: false },
    items: [{ kind }],
  }) as unknown as PaymentVoucher;

describe('voucherActions', () => {
  it('does not offer to void a paid voucher that contains a DP', () => {
    expect(voucherActions(voucher('PAID', 'DP')).void).toBe(false);
  });

  it('keeps the current void options for unpaid DP and paid settlement vouchers', () => {
    expect(voucherActions(voucher('DRAFT', 'DP')).void).toBe(true);
    expect(voucherActions(voucher('PAID', 'SETTLEMENT')).void).toBe(true);
  });

  it('requires submission and approval before paying when the site enables PV approval', () => {
    const draft = { ...voucher('DRAFT', 'SETTLEMENT'), approvalRequired: true };
    expect(voucherActions(draft).submit).toBe(true);
    expect(voucherActions(draft).pay).toBe(false);
    const pending = {
      ...draft,
      status: 'PENDING_APPROVAL' as const,
      approval: { ...draft.approval, canDecide: true },
    };
    expect(voucherActions(pending).decide).toBe(true);
    expect(voucherActions(pending).pay).toBe(false);
    expect(voucherActions({ ...draft, status: 'APPROVED' }).issue).toBe(true);
    expect(voucherActions({ ...draft, status: 'ISSUED' }).pay).toBe(true);
    expect(voucherActions({ ...draft, status: 'REJECTED' }).void).toBe(false);
  });

  it('allows an old draft without approval to be paid', () => {
    expect(voucherActions(voucher('DRAFT', 'SETTLEMENT')).pay).toBe(true);
  });
});

describe('billActions', () => {
  const bill = (status: PurchaseBill['status']) =>
    ({
      status,
      paidAmount: 0,
      returnedAmount: 0,
      creditAppliedAmount: 0,
      heldAmount: 0,
      requestableAmount: 100,
      remainingAmount: 100,
    }) as PurchaseBill;

  it('does not offer a return for an advance invoice', () => {
    expect(billActions(bill('VERIFIED'), true).createReturn).toBe(false);
    expect(billActions(bill('VERIFIED')).createReturn).toBe(true);
  });

  it('allows adding attachments only while the bill is a draft', () => {
    expect(billActions(bill('DRAFT')).attach).toBe(true);

    for (const status of ['VERIFIED', 'PARTIAL_PAID', 'PAID', 'VOID'] as const) {
      expect(billActions(bill(status)).attach).toBe(false);
    }
  });
});
