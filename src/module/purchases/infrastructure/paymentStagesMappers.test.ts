import { toPaymentVoucher } from '@/module/purchases/infrastructure/purchaseDocumentMappers';
import type { PaymentVoucherDto } from '@/module/purchases/infrastructure/purchaseDto';

describe('payment stage response mapping', () => {
  it('keeps the labels the server returned on a payment voucher item', () => {
    const voucher = toPaymentVoucher({
      id: 'pv1',
      transactionNumber: 'PV-001',
      transactionDate: '2026-12-01',
      createdBy: 'user1',
      createdAt: '2026-12-01T00:00:00.000Z',
      vendor: { id: 'v1', displayName: 'Vendor' },
      status: 'PAID',
      totalAmount: 950000,
      depositAccount: { id: 'bank-1', name: 'BCA Operasional' },
      paymentSchedule: '2026-12-08T00:00:00.000Z',
      itemRefs: [
        {
          kind: 'SETTLEMENT',
          amount: 950000,
          paymentRequest: { id: 'pr1', transactionNumber: 'PR-001' },
          bill: { id: 'bill1', transactionNumber: 'INV-001' },
          paymentStages: [{ label: 'Termin 2 — BAPP November' }],
        },
      ],
    } as unknown as PaymentVoucherDto);

    expect(voucher.items[0].paymentStages).toEqual([{ label: 'Termin 2 — BAPP November' }]);
    expect(voucher).toMatchObject({
      depositAccountId: 'bank-1',
      depositAccountName: 'BCA Operasional',
      paymentSchedule: '2026-12-08',
    });
  });
});
