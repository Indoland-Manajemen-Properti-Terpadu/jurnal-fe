/** The tabs of the bill list: not yet verified, owed, overdue, paid, voided. */
export type BillDisplayStatus = 'DRAFT' | 'UNPAID' | 'OVERDUE' | 'PAID' | 'VOID';

export type PaymentVoucherStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'ISSUED'
  | 'PAID'
  | 'VOID';

export type PurchaseReturnStatus = 'DRAFT' | 'POSTED' | 'VOID';
