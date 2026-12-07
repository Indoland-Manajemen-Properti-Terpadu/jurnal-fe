import { mapPayablesReport } from './usePayablesReport';

const totals = {
  billCount: 1,
  totalRemaining: 500,
  current: 500,
  days1to30: 0,
  days31to60: 0,
  days61to90: 0,
  over90: 0,
};

describe('mapPayablesReport', () => {
  it('preserves an omitted invoice collection so the page can explain the missing detail', () => {
    const report = mapPayablesReport({
      asOf: '2026-12-04T00:00:00.000Z',
      rows: [],
      totals,
    });

    expect(report.invoices).toBeUndefined();
  });

  it('normalizes invoice vendor and date fields when the service returns invoice rows', () => {
    const report = mapPayablesReport({
      asOf: '2026-12-04T00:00:00.000Z',
      rows: [],
      totals,
      invoices: [
        {
          id: 'bill-1',
          transactionNumber: 'FKT-001',
          vendor: { id: 'vendor-1', name: 'PT Contoh' },
          dueDate: '2026-12-11T00:00:00.000Z',
          daysOverdue: 0,
          agingBucket: 'current',
          remainingAmount: 500,
        },
      ],
    });

    expect(report.invoices).toEqual([
      {
        id: 'bill-1',
        vendorId: 'vendor-1',
        transactionNumber: 'FKT-001',
        vendorInvoiceNumber: '',
        vendorName: 'PT Contoh',
        dueDate: '2026-12-11',
        daysOverdue: 0,
        agingBucket: 'current',
        remainingAmount: 500,
      },
    ]);
  });
});
