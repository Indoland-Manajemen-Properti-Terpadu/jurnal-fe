import type { PayablesAgingRow, PayableInvoice } from '@/module/purchases/domain/purchaseDocuments';
import { AGING_BUCKETS, type AgingBucketKey } from './payablesView';

export type PayablesAgeFilter = 'all' | 'overdue' | 'dueWithin7' | AgingBucketKey;

export interface PayablesPage<T> {
  items: T[];
  page: number;
  pageCount: number;
  total: number;
}

export interface PayablesLedgerAccount {
  accountNumber: string;
  isHead: boolean;
  closing: { debit: number | null; credit: number | null } | null;
}

export const dueWithinSevenDays = (
  invoices: readonly PayableInvoice[],
  asOf: string
): { count: number; amount: number } => {
  const due = invoices.filter((invoice) => isDueWithinSevenDays(invoice, asOf));
  return {
    count: due.length,
    amount: due.reduce((total, invoice) => total + invoice.remainingAmount, 0),
  };
};

export const isDueWithinSevenDays = (invoice: PayableInvoice, asOf: string): boolean => {
  if (!invoice.dueDate || invoice.daysOverdue > 0) return false;
  const start = Date.parse(`${asOf.slice(0, 10)}T00:00:00Z`);
  const due = Date.parse(`${invoice.dueDate.slice(0, 10)}T00:00:00Z`);
  return (
    Number.isFinite(start) && Number.isFinite(due) && due >= start && due <= start + 7 * 86_400_000
  );
};

export const filterPayablesRows = (
  rows: readonly PayablesAgingRow[],
  search: string,
  age: PayablesAgeFilter,
  dueSoonVendorIds: ReadonlySet<string> = new Set(),
  matchingInvoiceVendorIds: ReadonlySet<string> = new Set()
): PayablesAgingRow[] => {
  const needle = search.trim().toLocaleLowerCase();
  return rows.filter((row) => {
    const matchesSearch =
      !needle ||
      row.vendorName.toLocaleLowerCase().includes(needle) ||
      row.vendorId.toLocaleLowerCase().includes(needle) ||
      matchingInvoiceVendorIds.has(row.vendorId);
    const matchesAge =
      age === 'all' ||
      (age === 'dueWithin7'
        ? dueSoonVendorIds.has(row.vendorId)
        : age === 'overdue'
          ? AGING_BUCKETS.filter((key) => key !== 'current').some((key) => row[key] > 0)
          : row[age] > 0);
    return matchesSearch && matchesAge;
  });
};

const normalizeBucket = (value: string): string =>
  value.toLocaleLowerCase().replace(/[^a-z0-9]/g, '');

const bucketFor = (value: string): AgingBucketKey | null => {
  const bucket = normalizeBucket(value);
  if (['current', 'notdue', 'notdueyet', 'notyetdue'].includes(bucket)) return 'current';
  if (['days1to30', '1to30', 'overdue1to30', '1to30days', 'days130', '130'].includes(bucket)) {
    return 'days1to30';
  }
  if (
    ['days31to60', '31to60', 'overdue31to60', '31to60days', 'days3160', '3160'].includes(bucket)
  ) {
    return 'days31to60';
  }
  if (
    ['days61to90', '61to90', 'overdue61to90', '61to90days', 'days6190', '6190'].includes(bucket)
  ) {
    return 'days61to90';
  }
  if (['over90', 'days90plus', '90plus', 'morethan90', 'gt90', 'over90days'].includes(bucket)) {
    return 'over90';
  }
  return null;
};

const matchesBucket = (value: string, age: PayablesAgeFilter): boolean => {
  if (age === 'all') return true;
  const bucket = bucketFor(value);
  if (age === 'overdue') return bucket !== null && bucket !== 'current';
  if (age === 'current') return bucket === 'current';
  return bucket === age;
};

export const filterPayableInvoices = (
  invoices: readonly PayableInvoice[],
  search: string,
  age: PayablesAgeFilter,
  asOf?: string
): PayableInvoice[] => {
  const needle = search.trim().toLocaleLowerCase();
  return invoices.filter((invoice) => {
    const matchesSearch =
      !needle ||
      invoice.transactionNumber.toLocaleLowerCase().includes(needle) ||
      invoice.vendorInvoiceNumber.toLocaleLowerCase().includes(needle) ||
      invoice.vendorName.toLocaleLowerCase().includes(needle);
    const matchesAge =
      age === 'dueWithin7'
        ? Boolean(asOf && isDueWithinSevenDays(invoice, asOf))
        : matchesBucket(invoice.agingBucket, age);
    return matchesSearch && matchesAge;
  });
};

export const paginate = <T>(
  items: readonly T[],
  requestedPage: number,
  pageSize: number
): PayablesPage<T> => {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.max(1, Math.min(requestedPage, pageCount));
  const start = (page - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), page, pageCount, total: items.length };
};

const balance = (account: PayablesLedgerAccount): number =>
  (account.closing?.credit ?? 0) - (account.closing?.debit ?? 0);

/** Liability balances are credit-normal; a matching parent account already includes its children. */
export const getPayablesGlBalance = (
  accounts: readonly PayablesLedgerAccount[],
  accountNumber: string
): number | null => {
  const parent = accounts.find((account) => account.accountNumber === accountNumber);
  if (parent?.closing) return balance(parent);
  const leaves = accounts.filter(
    (account) =>
      account.accountNumber.startsWith(`${accountNumber}-`) &&
      !account.isHead &&
      account.closing !== null
  );
  return leaves.length > 0 ? leaves.reduce((total, account) => total + balance(account), 0) : null;
};

export const comparePayablesToGl = (
  payablesAmount: number,
  ledgerAmount: number | null,
  precision = 2
): { status: 'match' | 'difference' | 'unavailable'; difference: number | null } => {
  if (ledgerAmount === null) return { status: 'unavailable', difference: null };
  const scale = 10 ** Math.max(0, precision);
  const rounded = Math.round((ledgerAmount - payablesAmount) * scale) / scale;
  const difference = Object.is(rounded, -0) ? 0 : rounded;
  return { status: difference === 0 ? 'match' : 'difference', difference };
};
