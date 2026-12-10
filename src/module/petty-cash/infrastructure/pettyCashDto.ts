import type {
  AdvanceStatus,
  CountStatus,
  FundStatus,
  ReimbursementStatus,
  VoucherSource,
  VoucherStatus,
} from '@/module/petty-cash/domain/pettyCashStatus';

/** Raw `/v1/petty-cash` response shapes (docs/petty-cash/API-REAL-SHAPES.md). Only fields the app reads. */
export interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

export interface PageDto<T> {
  results: T[];
  page: number;
  limit: number;
  totalPages: number;
  totalResults: number;
}

export interface UserRefDto {
  id: string;
  name: string;
  email: string;
}

export interface AccountRefDto {
  id: string;
  name: string;
  accountNumber: string;
}

export interface TaxRefDto {
  id: string;
  name: string;
  rate: number;
}

export interface FundPocketDto {
  code: string;
  name: string;
  type: 'CASH' | 'BANK' | 'EWALLET';
  provider?: string | null;
  accountNumber?: string | null;
  accountHolder?: string | null;
  isActive: boolean;
  balance: number;
}

export interface FundDto {
  id: string;
  code: string;
  name: string;
  account: AccountRefDto;
  pagu: number;
  custodian: UserRefDto;
  warningThresholdPct: number;
  voucherApprovalThreshold: number | null;
  attachmentRequiredThreshold: number | null;
  voucherDailyRecipientLimit?: number | null;
  requireCountBeforeReimbursement: boolean;
  requireWitness: boolean;
  singleUserOverride: boolean;
  advanceMaxAmount: number;
  advanceApprovalThreshold: number;
  advanceSettlementDays: number;
  advanceExcludeSaturday: boolean;
  advanceExcludeSunday: boolean;
  status: FundStatus;
  pockets?: FundPocketDto[];
  closedAt: string | null;
  cashBalance: number;
  availableCash: number;
  reservedAmount: number;
  pendingVoucherAmount: number;
  outstandingAdvanceAmount: number;
  unsettledVariance: number;
  replenishmentAmount: number;
  availableCashRatio: number;
  needsReplenishment: boolean;
  isBalanced: boolean;
  lastCountAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VoucherLineDto {
  lineNo: number;
  /** An object in the voucher detail, a bare id in list items. */
  expenseAccount: AccountRefDto | string;
  description: string;
  amount: number;
  tax: TaxRefDto | string | null;
  taxAmount: number;
  taxInclusive?: boolean | null;
  /** Ids of the tags on the line; names come from `lookups.tags`. */
  tags?: string[];
}

export interface AttachmentDto {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export interface VoucherDto {
  id: string;
  fund: { id: string; code: string; name: string; custodian: string };
  voucherNumber: string;
  pocket?: string;
  source: VoucherSource;
  advance: string | null;
  transactionDate: string;
  beneficiary: string;
  description: string;
  receiptNumber: string;
  taxInvoiceNumber: string | null;
  pphDeclaration?: 'NOT_REQUIRED' | null;
  canDecide?: boolean | null;
  vendorTaxId: string | null;
  lines: VoucherLineDto[];
  totalAmount: number;
  status: VoucherStatus;
  requestedBy: UserRefDto | null;
  submittedAt: string | null;
  approvedBy: UserRefDto | null;
  approvedAt: string | null;
  rejectedReason: string | null;
  rejectedAt: string | null;
  voidReason: string | null;
  voidedAt: string | null;
  reimbursement: string | null;
  attachments?: AttachmentDto[];
  warnings?: Array<{ code: string; message: string }>;
  createdAt: string;
  updatedAt: string;
}

export interface CashBookEntryDto {
  id: string;
  seq: number;
  txnDate: string;
  type: string;
  direction: 'IN' | 'OUT';
  amount: number;
  runningBalance: number;
  pocket?: string | null;
  pocketBalance?: number | null;
  refType: string;
  refId: string;
  journal: string | null;
  memo: string;
  createdAt: string;
}

export interface CashBookDto extends PageDto<CashBookEntryDto> {
  fund: { id: string; code: string; name: string };
  openingBalance: number;
  closingBalance: number;
}

export interface LookupsDto {
  expenseAccounts: AccountRefDto[];
  pocketTypes?: Array<{ value: string; label: string }>;
  bankAccounts: AccountRefDto[];
  taxes: TaxRefDto[];
  tags: Array<{ id: string; name: string; color: string }>;
  users: UserRefDto[];
}

export interface MyPermissionsDto {
  role: string;
  permissions: Array<{
    menuId: string;
    name: string;
    create: boolean;
    read: boolean;
    update: boolean;
    delete: boolean;
  }>;
}

export type VarianceTypeDto = 'SHORT' | 'OVER' | 'BALANCED';

export type PendingApproverDto =
  | {
      level: number;
      name: string;
      mode: 'ANY' | 'ALL';
      roles: Array<{ id: string; name: string; approved: boolean }>;
    }
  | { level: string; label: string };

export interface CountDto {
  id: string;
  fund: { id: string; code: string; name: string; custodian: string };
  countNumber: string;
  countedAt: string;
  countedBy: UserRefDto | null;
  witnessedBy: UserRefDto | null;
  /** Banknote pieces by denomination, plus a nested `coins` object. */
  denominations: Record<string, number | Record<string, number>>;
  totalPhysicalCash: number;
  /** Cash plus every non-cash pocket, when the fund has pockets. */
  totalCounted?: number;
  pocketResults?: Array<{
    pocket: string;
    name: string;
    type: 'CASH' | 'BANK' | 'EWALLET';
    bookBalance: number;
    expected: number;
    counted: number;
    variance: number;
  }>;
  pendingVoucherTotal: number;
  outstandingAdvanceTotal: number;
  expectedCash: number;
  varianceAmount: number;
  varianceType: VarianceTypeDto;
  reason: string | null;
  status: CountStatus;
  submittedAt: string | null;
  approvedBy: UserRefDto | null;
  approvedAt: string | null;
  rejectedBy: UserRefDto | null;
  rejectedAt: string | null;
  rejectedReason: string | null;
  settledByReimbursement: string | null;
  pendingApprovers?: PendingApproverDto[];
  canDecide?: boolean | null;
  isStale?: boolean;
  createdAt: string;
}

export interface ReimbursementItemDto {
  /** An object in the detail answer, a bare id in list items. */
  voucher:
    | string
    | {
        id: string;
        voucherNumber: string;
        transactionDate: string;
        beneficiary: string;
        totalAmount: number;
        status: VoucherStatus;
        expenseJournal?: string | null;
      };
  amount: number;
}

export interface ReimbursementDto {
  id: string;
  reimbursementNumber: string;
  fund: { id: string; code: string; name: string; custodian: string };
  requestDate: string;
  bankAccount: AccountRefDto;
  count: {
    id: string;
    countNumber: string;
    countedAt: string;
    varianceAmount: number;
    varianceType: VarianceTypeDto;
    status: CountStatus;
  } | null;
  items: ReimbursementItemDto[];
  voucherTotal: number;
  varianceAmount: number;
  totalAmount: number;
  status: ReimbursementStatus;
  notes: string | null;
  submittedBy: UserRefDto | null;
  submittedAt: string | null;
  approvedBy: UserRefDto | null;
  approvedAt: string | null;
  rejectedBy: UserRefDto | null;
  rejectedAt: string | null;
  rejectedReason: string | null;
  cancelledBy: UserRefDto | null;
  cancelledAt: string | null;
  disbursedBy: UserRefDto | null;
  disbursedAt: string | null;
  disbursementDate: string | null;
  journal: string | null;
  journals?: string[];
  cashBalanceAfter?: number;
  pocket?: string | null;
  pendingApprovers?: PendingApproverDto[];
  canDecide?: boolean | null;
}

export interface DatedJournalPreviewDto {
  date: string;
  kind?: 'VOUCHER' | 'FUNDING' | string;
  lines: Array<{ account: string; debit: number; credit: number }>;
}

export interface ReplenishmentPreviewDto {
  voucherTotal: number;
  varianceAmount: number;
  varianceType: VarianceTypeDto;
  totalAmount: number;
  voucherCount: number;
  countId: string | null;
  expenseBreakdown: Array<{ accountId: string; account: string; amount: number }>;
  taxBreakdown: Array<{ accountId: string; account: string; amount: number }>;
  datedJournalPreview: DatedJournalPreviewDto[];
  isBalanced: boolean;
  cashAfterDisbursement: number;
  warnings: Array<{ code: string; message: string }>;
}

export interface ReplenishmentDisbursementPreviewDto {
  voucherTotal: number;
  varianceAmount: number;
  varianceType: VarianceTypeDto;
  totalAmount: number;
  voucherCount?: number;
  countId?: string | null;
  expenseBreakdown?: Array<{ accountId: string; account: string; amount: number }>;
  taxBreakdown?: Array<{ accountId: string; account: string; amount: number }>;
  /** Some API responses use `journalPreview` for this same dated list. */
  datedJournalPreview?: DatedJournalPreviewDto[];
  journalPreview?: DatedJournalPreviewDto[];
  isBalanced: boolean;
  cashAfterDisbursement: number;
  warnings?: Array<{ code: string; message: string }>;
  bankAccountId?: string;
  pocket?: string | null;
  submittedTotalAmount?: number;
  changedSinceSubmission?: boolean;
}

export interface AdvanceSettlementLineDto {
  lineNo: number;
  /** An object in the detail answer; list items may carry only the id. */
  expenseAccount: AccountRefDto | string | null;
  description: string;
  amount: number;
}

export interface AdvanceDto {
  id: string;
  advanceNumber: string;
  canDecide?: boolean | null;
  /** Newer detail responses expose whether the current user may verify this advance. */
  canVerify?: boolean | null;
  advanceAccount?: string | null;
  disbursementJournal?: string | null;
  cashSettlementJournals?: string[] | null;
  settlementJournal?: string | null;
  fund: { id: string; code: string; name: string; custodian: string };
  disbursePocket?: string | null;
  requester: UserRefDto;
  purpose: string;
  requestedAmount: number;
  amount: number;
  status: AdvanceStatus;
  approvedBy: UserRefDto | null;
  approvedAt: string | null;
  rejectedReason: string | null;
  disbursedBy: UserRefDto | null;
  disbursedAt: string | null;
  dueAt: string | null;
  cashSettledNet: number;
  custodianVerifiedBy: UserRefDto | null;
  custodianVerifiedAt: string | null;
  financeVerifiedBy: UserRefDto | null;
  financeVerifiedAt: string | null;
  settlementRejectedReason: string | null;
  voucher: { id: string; voucherNumber: string; status: VoucherStatus } | string | null;
  receivableJournal: string | null;
  receivableAmount: number;
  convertedAt: string | null;
  statusHistory: Array<{ status: AdvanceStatus; at: string; by: string; note: string | null }>;
  settlement: {
    beneficiary?: string;
    description?: string;
    receiptNumber?: string;
    transactionDate?: string | null;
    actualTotal?: number;
    lines?: AdvanceSettlementLineDto[];
    submittedAt?: string | null;
  };
  attachments?: AttachmentDto[];
  outstandingAmount: number;
  isOverdue: boolean;
  createdAt: string;
}

export interface AdvanceStatusDto {
  user: UserRefDto;
  isBlocked: boolean;
  reasons: Array<{ type: 'MANUAL' | 'OVERDUE'; reason: string; since?: string | null }>;
  restriction: { overdueOverrideUntil: string | null } | null;
  outstandingAmount: number;
}
