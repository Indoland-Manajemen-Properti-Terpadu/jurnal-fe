export type AgingKind = 'receivable' | 'payable';
export type AgingGroup = 'party' | 'invoice' | 'unit';
export const AGING_BUCKETS = [
  'current',
  'days1to30',
  'days31to60',
  'days61to90',
  'over90',
] as const;
export type AgingBucket = (typeof AGING_BUCKETS)[number];

export interface AgingAmounts {
  current: number;
  days1to30: number;
  days31to60: number;
  days61to90: number;
  over90: number;
  total: number;
}

export interface AgingInvoice {
  id: string;
  transactionNumber: string;
  documentType: 'sale' | 'purchaseBill' | 'expense';
  referenceNumber?: string;
  transactionDate: string;
  dueDate: string | null;
  party: { id: string; name: string } | null;
  unit: { id: string; name: string } | null;
  daysPastDue: number;
  agingBucket: AgingBucket;
  originalAmount: number;
  paidAmount: number;
  returnedAmount: number;
  creditAppliedAmount: number;
  remainingAmount: number;
}

export interface AgingRow extends AgingAmounts {
  id: string;
  name: string;
  party: { id: string; name: string } | null;
  invoiceCount: number;
  invoices: AgingInvoice[];
}

/** A row of a table page. Its invoices are read when it opens; a table of invoices carries the invoice itself. */
export type AgingPageRow = Omit<AgingRow, 'invoices'> & { invoice?: AgingInvoice };

/** One date of one report, with the filters that narrow its table. */
export interface AgingTableFilters {
  kind: AgingKind;
  asOf: string;
  groupBy: AgingGroup;
  search?: string;
  bucket?: AgingBucket | null;
}

export interface AgingRowsPage {
  asOf: string;
  precision: number;
  rows: AgingPageRow[];
  /** Totals of every row the filters leave, not of this page. */
  totals: AgingAmounts;
  percentages: AgingAmounts;
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export type AgingExportFormat = 'pdf' | 'xlsx' | 'csv';

/** Totals, aging buckets and ledger check of the whole report date; the table is read apart. */
export type AgingOverview = Pick<
  AgingReport,
  'kind' | 'asOf' | 'precision' | 'summary' | 'reconciliation' | 'outsideAging' | 'futureInvoices'
> & { aging: Record<AgingBucket, { amount: number; count: number }> };

export interface AgingReport {
  kind: AgingKind;
  precision: number;
  asOf: string;
  groupBy: AgingGroup;
  rows: AgingRow[];
  /** Absent from the summary: the same invoices are in `rows`. */
  invoices?: AgingInvoice[];
  totals: AgingAmounts;
  percentages: AgingAmounts;
  summary: {
    total: number;
    invoiceCount: number;
    partyCount: number;
    overdue: { amount: number; count: number };
    over90: { amount: number; count: number; percent: number };
  };
  reconciliation: {
    scope: 'site';
    invoiceBalance: number;
    ledgerBalance: number;
    difference: number;
    status: string;
    ledgerUrl?: string;
    accounts: Array<{
      id?: string;
      accountNumber?: string;
      name?: string;
      label?: string;
      amount?: number;
    }>;
    /** Absent from the summary; the full report lists them. */
    journals?: Array<{
      id?: string;
      journalId?: string;
      transactionNumber?: string;
      label?: string;
      date?: string;
      journalDate?: string;
      amount?: number;
      differenceAmount?: number;
      invoiceIds?: string[];
      accounts?: Array<{ accountNumber: string; debit: number; credit: number }>;
    }>;
    adjustments?: Array<{
      label?: string;
      reason?: string;
      amount?: number;
      differenceAmount?: number;
    }>;
    explainedDifference?: number;
    unexplainedDifference?: number;
  };
  outsideAging: Array<{ accountNumber: string; label: string; amount: number }>;
  futureInvoices?: { count: number; amount: number; message: string };
  warnings: string[];
}

export interface AgingFilters {
  kind: AgingKind;
  asOf: string;
  groupBy: AgingGroup;
  search?: string;
  /** `summary` leaves out the reconciliation journals and warnings, which are slow to build. */
  detail?: 'summary' | 'full';
}
