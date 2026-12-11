export interface VendorCreditLine {
  id: string;
  source: 'ADVANCE' | 'RETURN';
  number: string;
  date: string;
  amount: number;
  available: number;
}

export interface VendorCredits {
  lines: VendorCreditLine[];
  total: number;
}

export interface PayablesAgingRow {
  vendorId: string;
  vendorName: string;
  billCount: number;
  totalRemaining: number;
  current: number;
  days1to30: number;
  days31to60: number;
  days61to90: number;
  over90: number;
}

export interface PayablesAging {
  asOf: string;
  precision?: number;
  rows: PayablesAgingRow[];
  totals: Omit<PayablesAgingRow, 'vendorId' | 'vendorName'>;
  invoices?: PayableInvoice[];
}

export interface PayableInvoice {
  id: string;
  vendorId?: string;
  transactionNumber: string;
  vendorInvoiceNumber: string;
  vendorName: string;
  dueDate: string;
  daysOverdue: number;
  agingBucket: string;
  remainingAmount: number;
}
