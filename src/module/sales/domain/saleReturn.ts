import { fromCents, toCents } from './saleMoney';
import type { SaleTaxBreakdown } from './saleTaxBreakdown';
import type { AmountCount, SaleDocCustomer, SaleDocListParams } from './saleDocument';

export type ReturnStatus = 'DRAFT' | 'PENDING_APPROVAL' | 'REJECTED' | 'POSTED' | 'VOID';
/** What the badge shows: the server's own word for where a return stands. */
export type ReturnDisplayStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'REJECTED'
  | 'ISSUED'
  | 'COMPLETED'
  | 'VOID';
export type ReturnSettlement = 'REDUCE_INVOICE' | 'CUSTOMER_CREDIT';

export const RETURN_TABS = [
  'draft',
  'pending',
  'rejected',
  'issued',
  'completed',
  'cancelled',
] as const;
export type ReturnTab = (typeof RETURN_TABS)[number];

/** Legacy preset reasons retained for older callers; the API now accepts free text. */
export const RETURN_REASONS = [
  'Salah tagih',
  'Jasa tidak jadi dilaksanakan',
  'Komplain kualitas',
  'Barang dikembalikan',
  'Lainnya',
] as const;
export type ReturnReason = (typeof RETURN_REASONS)[number];

export interface ReturnLine {
  id: string;
  /** The invoice line this return line takes back (`items[]._id` of the invoice). */
  saleItem: string;
  product: { id: string; name: string } | null;
  description: string;
  quantity: number;
  amount: number;
  discountAmount: number;
  taxAmount: number;
  withholdingAmount: number;
  taxBreakdown?: SaleTaxBreakdown[];
}

export interface ReturnApplication {
  id: string;
  /** The invoice the credit paid. */
  sale: string | null;
  saleNumber: string;
  amount: number;
  appliedAt: string | null;
  voided: boolean;
}

export interface ReturnRefundRequest {
  id: string;
  requestId: string;
  requestNumber: string;
  voucherId: string | null;
  voucherNumber: string;
  amount: number;
  status: string;
  requestedAt: string | null;
  paidAt: string | null;
}

export type ReturnActivityType =
  | 'CREATED'
  | 'POSTED'
  | 'CREDIT_APPLIED'
  | 'CREDIT_UNAPPLIED'
  | 'REFUNDED'
  | 'VOIDED';

/** One line of the server's history of a return, oldest first as the API sends it. */
export interface ReturnActivity {
  /** A type this app does not know is kept as written and shown with the server's label. */
  type: ReturnActivityType | string;
  /** The server's own wording, Indonesian. */
  label: string;
  note?: string;
  at: string | null;
  by: string;
  /** Credit applied or refunded, when the entry moves money. */
  amount: number | null;
  /** The invoice a credit was applied to. */
  saleNumber: string;
  /** An application that was taken back later. */
  voided: boolean;
}

export interface SaleReturn {
  id: string;
  transactionNumber: string;
  transactionDate: string | null;
  customer: SaleDocCustomer | null;
  /** Id of the invoice this return corrects. */
  sale: string | null;
  saleNumber: string;
  reason: string;
  settlement: ReturnSettlement;
  memo: string;
  items: ReturnLine[];
  amount: number;
  discountAmount: number;
  net: number;
  taxAmount: number;
  withholdingAmount: number;
  taxBreakdown?: SaleTaxBreakdown[];
  finalAmount: number;
  /** How much of the invoice's balance this return took off. */
  appliedToInvoice: number;
  creditUsed: number;
  creditRemaining: number;
  refundAmount: number;
  refundHeld: number;
  refundRequests: ReturnRefundRequest[];
  status: ReturnStatus;
  displayStatus: ReturnDisplayStatus;
  applications: ReturnApplication[];
  /** The journal of an issued return; null for a draft. */
  journalId: string | null;
  /** Empty on a server that does not send a history yet. */
  activities: ReturnActivity[];
  postedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  approvalStage?: number | null;
  canDecide?: boolean;
  rejectionReason?: string;
  pendingApprovers?: {
    name: string;
    mode: string;
    roles: { id: string; name: string; approved: boolean }[];
  }[];
}

export interface ReturnSummary {
  thisMonth: AmountCount;
  /** Customer credit not yet used or refunded. */
  credit: AmountCount;
  /** Drafts waiting to be issued. */
  waiting: AmountCount;
  counts: Record<ReturnTab, number>;
}

export type ReturnListParams = SaleDocListParams<ReturnTab> & {
  period?: 'all';
  sale?: string;
  actionable?: boolean;
};

export interface ReturnActionSet {
  edit: boolean;
  /** "Terbitkan": posts the journal. */
  issue: boolean;
  remove: boolean;
  /** Cancels an issued return; refused while its credit is used or refunded. */
  cancel: boolean;
  cancelBlocked: boolean;
  applyCredit: boolean;
  refund: boolean;
  cancelRefund: boolean;
  /** An unused application can be taken back. */
  cancelApplication: boolean;
}

/**
 * What was put against invoices. The server's `creditUsed` also counts a refund, so a refunded
 * return would read as "used" while its list of uses is empty.
 */
export const creditAppliedOf = (ret: Pick<SaleReturn, 'applications'>): number =>
  fromCents(
    ret.applications.reduce(
      (sum, application) => (application.voided ? sum : sum + toCents(application.amount)),
      0
    )
  );

/**
 * What a return offers in its current state, from the sales API guide. The server decides and a
 * refusal is shown to the user; rights are applied separately.
 */
export const returnActions = (
  ret: Pick<
    SaleReturn,
    | 'status'
    | 'creditRemaining'
    | 'creditUsed'
    | 'refundAmount'
    | 'refundHeld'
    | 'refundRequests'
    | 'applications'
  >
): ReturnActionSet => {
  const draft = ret.status === 'DRAFT' || ret.status === 'REJECTED';
  const posted = ret.status === 'POSTED';
  const refunded = ret.refundAmount > 0;
  const hasCredit = ret.creditRemaining > 0;
  return {
    edit: draft,
    issue: ret.status === 'DRAFT',
    remove: draft,
    cancel: posted,
    cancelBlocked: posted && (ret.creditUsed > 0 || refunded || ret.refundHeld > 0),
    applyCredit: posted && hasCredit,
    refund: posted && hasCredit,
    cancelRefund: posted && refunded && ret.refundRequests.length === 0,
    cancelApplication: posted && ret.applications.some((application) => !application.voided),
  };
};

/** What the signed-in user may do with returns (`JP-SALES-RETURN`). */
export interface ReturnRights {
  create: boolean;
  update: boolean;
  delete: boolean;
}

export const allowedReturnActions = (
  actions: ReturnActionSet,
  rights: ReturnRights
): ReturnActionSet => ({
  edit: actions.edit && rights.update,
  issue: actions.issue && rights.update,
  remove: actions.remove && rights.delete,
  cancel: actions.cancel && rights.delete,
  cancelBlocked: actions.cancelBlocked,
  applyCredit: actions.applyCredit && rights.update,
  refund: actions.refund && rights.update,
  cancelRefund: actions.cancelRefund && rights.delete,
  cancelApplication: actions.cancelApplication && rights.delete,
});
