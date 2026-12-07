import type { PayablesAgingRow, PayableInvoice } from '@/module/purchases/domain/purchaseDocuments';
import {
  comparePayablesToGl,
  dueWithinSevenDays,
  filterPayablesRows,
  filterPayableInvoices,
  getPayablesGlBalance,
  paginate,
  type PayablesLedgerAccount,
} from './payablesReport';

const agingRow = (overrides: Partial<PayablesAgingRow> = {}): PayablesAgingRow => ({
  vendorId: 'vendor-1',
  vendorName: 'PT Contoh',
  billCount: 2,
  totalRemaining: 1500,
  current: 1000,
  days1to30: 500,
  days31to60: 0,
  days61to90: 0,
  over90: 0,
  ...overrides,
});

const invoice = (overrides: Partial<PayableInvoice> = {}): PayableInvoice => ({
  id: 'bill-1',
  transactionNumber: 'FKT/001',
  vendorInvoiceNumber: 'INV-001',
  vendorName: 'PT Contoh',
  dueDate: '2026-12-11',
  daysOverdue: 0,
  agingBucket: 'current',
  remainingAmount: 750,
  ...overrides,
});

const account = (
  accountNumber: string,
  debit: number,
  credit: number,
  isHead = false
): PayablesLedgerAccount => ({
  accountNumber,
  isHead,
  closing: { debit, credit },
});

describe('payablesReport', () => {
  it('totals invoices due today through seven days ahead and excludes overdue bills', () => {
    expect(
      dueWithinSevenDays(
        [
          invoice({ dueDate: '2026-12-04', remainingAmount: 100 }),
          invoice({ id: 'bill-2', dueDate: '2026-12-11', remainingAmount: 250 }),
          invoice({ id: 'bill-3', dueDate: '2026-12-03', daysOverdue: 1, remainingAmount: 500 }),
          invoice({ id: 'bill-4', dueDate: '', remainingAmount: 900 }),
        ],
        '2026-12-04'
      )
    ).toEqual({ count: 2, amount: 350 });
  });

  it('filters vendor rows by search and positive aging bucket', () => {
    const rows = [
      agingRow(),
      agingRow({ vendorId: 'vendor-2', vendorName: 'CV Lain', days1to30: 0 }),
    ];
    expect(filterPayablesRows(rows, 'cont', 'days1to30').map((row) => row.vendorId)).toEqual([
      'vendor-1',
    ]);
    expect(filterPayablesRows(rows, '', 'over90')).toEqual([]);
  });

  it('filters vendors with invoices due within seven days', () => {
    const rows = [agingRow(), agingRow({ vendorId: 'vendor-2', vendorName: 'CV Lain' })];
    expect(
      filterPayablesRows(rows, '', 'dueWithin7', new Set(['vendor-2'])).map((row) => row.vendorId)
    ).toEqual(['vendor-2']);
  });

  it('filters invoice details by invoice or vendor search and age bucket', () => {
    const invoices = [
      invoice(),
      invoice({ id: 'bill-2', transactionNumber: 'FKT/002', agingBucket: 'over90' }),
    ];
    expect(filterPayableInvoices(invoices, 'pt contoh', 'all')).toHaveLength(2);
    expect(filterPayableInvoices(invoices, 'FKT/002', 'over90').map((item) => item.id)).toEqual([
      'bill-2',
    ]);
    expect(filterPayableInvoices(invoices, 'INV/NOPE', 'all')).toEqual([]);
  });

  it('does not treat an unknown server aging label as an overdue bucket', () => {
    expect(filterPayableInvoices([invoice({ agingBucket: 'UNMAPPED' })], '', 'overdue')).toEqual(
      []
    );
  });

  it('filters invoice details by the due-within-seven-days window', () => {
    const invoices = [
      invoice({ dueDate: '2026-12-11' }),
      invoice({ id: 'bill-2', dueDate: '2026-12-03', daysOverdue: 1 }),
    ];
    expect(
      filterPayableInvoices(invoices, '', 'dueWithin7', '2026-12-04').map((item) => item.id)
    ).toEqual(['bill-1']);
  });

  it('paginates within the available page range', () => {
    expect(paginate(['a', 'b', 'c'], 9, 2)).toEqual({
      items: ['c'],
      page: 2,
      pageCount: 2,
      total: 3,
    });
  });

  it('uses an exact payable account balance without adding its children twice', () => {
    expect(
      getPayablesGlBalance(
        [account('2-10200', 25, 1000, true), account('2-10200-01', 0, 1000)],
        '2-10200'
      )
    ).toBe(975);
  });

  it('adds leaf payable accounts when the parent account is absent', () => {
    expect(
      getPayablesGlBalance(
        [
          account('2-10200-01', 0, 600),
          account('2-10200-02', 100, 500),
          account('2-10200-03', 0, 200, true),
        ],
        '2-10200'
      )
    ).toBe(1000);
  });

  it('reports a rounded GL difference and an unavailable balance distinctly', () => {
    expect(comparePayablesToGl(1000, 999.996, 2)).toEqual({ status: 'match', difference: 0 });
    expect(comparePayablesToGl(1000, 975, 2)).toEqual({ status: 'difference', difference: -25 });
    expect(comparePayablesToGl(1000, null, 2)).toEqual({ status: 'unavailable', difference: null });
  });
});
