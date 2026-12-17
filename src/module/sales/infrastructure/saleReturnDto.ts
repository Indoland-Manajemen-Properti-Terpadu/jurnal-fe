import type { SaleDocCustomerDto } from './saleDocDto';
import type { SaleTaxBreakdownDto } from './saleTaxBreakdown';

type IdRef = { id?: string; _id?: string };

export type ReturnLineDto = IdRef & {
  saleItem?: string | IdRef | null;
  product?: (IdRef & { name?: string }) | null;
  description?: string;
  quantity?: unknown;
  amount?: unknown;
  discountAmount?: unknown;
  taxAmount?: unknown;
  withholdingAmount?: unknown;
  taxBreakdown?: SaleTaxBreakdownDto[];
};

export type ReturnApplicationDto = IdRef & {
  sale?: string | IdRef | null;
  saleNumber?: string;
  amount?: unknown;
  appliedAt?: string | null;
  voided?: boolean;
};

export type ReturnRefundRequestDto = IdRef & {
  request?: string | IdRef | null;
  requestNumber?: string;
  voucher?: string | IdRef | null;
  voucherNumber?: string;
  amount?: unknown;
  status?: string;
  requestedAt?: string | null;
  paidAt?: string | null;
};

export type ReturnActivityDto = {
  type?: string;
  label?: string;
  reason?: string;
  at?: string | null;
  by?: { id?: string; name?: string } | null;
  amount?: unknown;
  saleNumber?: string;
  voided?: boolean;
};

export type SaleReturnDto = IdRef & {
  transactionNumber?: string;
  transactionDate?: string | null;
  customer?: SaleDocCustomerDto | null;
  sale?: string | IdRef | null;
  saleNumber?: string;
  reason?: string;
  settlement?: string;
  /** The journal an issued return posted: an id, or the journal itself. */
  journalTransaction?: string | IdRef | null;
  memo?: string | null;
  items?: ReturnLineDto[];
  amount?: unknown;
  discountAmount?: unknown;
  net?: unknown;
  taxAmount?: unknown;
  withholdingAmount?: unknown;
  taxBreakdown?: SaleTaxBreakdownDto[];
  finalAmount?: unknown;
  appliedToInvoice?: unknown;
  creditUsed?: unknown;
  creditRemaining?: unknown;
  refundAmount?: unknown;
  refundHeld?: unknown;
  refundRequests?: ReturnRefundRequestDto[];
  status?: string;
  displayStatus?: string | null;
  applications?: ReturnApplicationDto[];
  activities?: ReturnActivityDto[];
  approvalStage?: number | null;
  canDecide?: boolean;
  rejectionReason?: string;
  pendingApprovers?: {
    name: string;
    mode: string;
    roles: { id: string; name: string; approved: boolean }[];
  }[];
  postedAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
};

type AmountCountDto = { amount?: unknown; count?: unknown };

export type ReturnSummaryDto = {
  thisMonth?: AmountCountDto;
  credit?: AmountCountDto;
  waiting?: AmountCountDto;
  counts?: {
    pending?: unknown;
    rejected?: unknown;
    draft?: unknown;
    issued?: unknown;
    completed?: unknown;
    cancelled?: unknown;
  };
};
