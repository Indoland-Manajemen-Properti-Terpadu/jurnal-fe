import { toPaymentVoucher } from './purchaseDocumentMappers';
import type { PaymentVoucherDto } from './purchaseDto';

const voucher = (status: string, approvalRequired: boolean): PaymentVoucherDto => ({
  id: 'pv-1',
  transactionNumber: 'PV/2026/12/0001',
  transactionDate: '2026-12-10',
  createdBy: 'finance-1',
  createdAt: '2026-12-10T10:00:00.000Z',
  vendor: { id: 'vendor-1', displayName: 'Vendor' },
  totalAmount: 100000,
  status,
  approvalRequired,
  canDecide: true,
  pendingApprovers: [
    {
      level: 0,
      name: 'Chief Finance',
      mode: 'ANY',
      roles: [{ id: 'role-1', name: 'Chief Finance', approved: false }],
    },
  ],
});

describe('PV approval mapping', () => {
  it('keeps site approval and decision rights from the backend', () => {
    const result = toPaymentVoucher(voucher('PENDING_APPROVAL', true));
    expect(result.approvalRequired).toBe(true);
    expect(result.approval.canDecide).toBe(true);
    expect(result.approval.pending[0].name).toBe('Chief Finance');
  });

  it('keeps the issued status when approval is off', () => {
    const result = toPaymentVoucher(voucher('ISSUED', false));
    expect(result.status).toBe('ISSUED');
    expect(result.approvalRequired).toBe(false);
  });
});
