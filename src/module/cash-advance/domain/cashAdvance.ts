export type CashAdvanceStatus =
  | 'DRAFT'
  | 'PENDING_VERIFICATION'
  | 'RETURNED'
  | 'APPROVED'
  | 'DISBURSED'
  | 'SETTLING'
  | 'CLOSED'
  | 'CANCELLED';

export interface CashAdvance {
  id: string;
  transactionNumber: string;
  transactionDate: string;
  dueDate: string;
  requester: { id: string; name: string } | null;
  beneficiary: { id: string; name: string } | null;
  purpose: string;
  requestedAmount: number;
  approvedAmount: number;
  disbursedAmount: number;
  usedAmount: number;
  refundedAmount: number;
  reimbursementDueAmount: number;
  reimbursedAmount: number;
  cashOutstanding: number;
  reimbursementOutstanding: number;
  overdue: boolean;
  status: CashAdvanceStatus;
  canEdit?: boolean;
  canCancel?: boolean;
  canVerify?: boolean;
  canReturn?: boolean;
  payoutRequests: string[];
  reimbursementRequests: string[];
  expenses: string[];
  history: Array<{
    action: string;
    at: string;
    note: string;
    by?: { id: string; name: string } | null;
    amount?: number;
  }>;
}

export interface CashAdvanceDraft {
  transactionDate: string;
  dueDate: string;
  beneficiary: string;
  purpose: string;
  requestedAmount: number;
}

export interface CashAdvanceList {
  results: CashAdvance[];
  page: number;
  limit: number;
  totalPages: number;
  totalResults: number;
}
