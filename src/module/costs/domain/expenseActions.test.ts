import { describe, expect, it } from 'vitest';
import type { Expense } from './expense';
import { buildExpenseActionItems, type ExpenseActionPermissions } from './expenseActions';

const expense = (paymentRequestRefs: Expense['paymentRequestRefs'] = []): Expense => ({
  id: 'expense-1',
  transactionNumber: 'EXP/2026/12/0001',
  transactionDate: '2026-12-01',
  vendorInvoiceNumber: 'INV-001',
  vendor: { id: 'vendor-1', name: 'Vendor' },
  dueDate: '2026-12-31',
  status: 'UNPAID',
  statusLabel: 'Belum dibayar',
  expenseStage: 'POSTED',
  verifiedAt: '2026-12-01',
  total: 100_000,
  subtotal: 100_000,
  taxAmount: 0,
  withholdingAmount: 0,
  withholdingTaxCode: '',
  withholdingTaxId: '',
  withholdingType: null,
  withholdingValue: 0,
  finalAmount: 100_000,
  paidAmount: 0,
  remainingAmount: 100_000,
  memo: '',
  taxInvoiceNumber: '',
  tags: [],
  createdBy: null,
  items: [],
  attachments: [],
  paymentRequestRefs,
  paidDirect: null,
  expenseReturnNote: '',
  expenseLog: [],
  approvalPlan: [],
  pendingApprovers: [],
  approvalStage: null,
  canDecide: false,
  canVerify: false,
  canReturn: false,
  canEdit: false,
  canSubmit: false,
  canVoid: false,
  isOwner: false,
  journalTransaction: null,
});

const permissions = (
  overrides: Partial<ExpenseActionPermissions> = {}
): ExpenseActionPermissions => ({
  canUpdateApproval: false,
  canCreatePaymentRequest: false,
  canCreatePaymentVoucher: false,
  isSuperAdmin: false,
  ...overrides,
});

describe('buildExpenseActionItems payment requests', () => {
  it('routes an approved request to the voucher action for users who can create vouchers', () => {
    const [item] = buildExpenseActionItems(
      [expense([{ id: 'request-1', number: 'PR-001', status: 'APPROVED', amount: 100_000 }])],
      permissions({ canCreatePaymentVoucher: true })
    );

    expect(item).toMatchObject({ kind: 'payment', paymentRequest: { id: 'request-1' } });
  });

  it('does not show an approved request as an action without voucher permission', () => {
    const items = buildExpenseActionItems(
      [expense([{ id: 'request-1', number: 'PR-001', status: 'APPROVED', amount: 100_000 }])],
      permissions({ canCreatePaymentRequest: true })
    );

    expect(items).toHaveLength(0);
  });

  it('keeps new payment requests available when no active request exists', () => {
    const [item] = buildExpenseActionItems(
      [expense()],
      permissions({ canCreatePaymentRequest: true })
    );

    expect(item).toMatchObject({ kind: 'payment', paymentRequest: null });
  });
});
