import { render, screen } from '@test-utils';
import type { PayablesAging } from '@/module/purchases/domain/purchaseDocuments';
import { PayablesKpis } from './PayablesKpis';

const data: PayablesAging = {
  asOf: '2026-12-04',
  precision: 0,
  rows: [],
  totals: {
    billCount: 2,
    totalRemaining: 1_000_000,
    current: 400_000,
    days1to30: 300_000,
    days31to60: 200_000,
    days61to90: 50_000,
    over90: 50_000,
  },
  invoices: [
    {
      id: 'bill-1',
      transactionNumber: 'FKT-001',
      vendorInvoiceNumber: 'INV-001',
      vendorName: 'PT Contoh',
      dueDate: '2026-12-11',
      daysOverdue: 0,
      agingBucket: 'current',
      remainingAmount: 250_000,
    },
  ],
};

describe('PayablesKpis', () => {
  it('shows four statistics without interactive controls', () => {
    render(
      <PayablesKpis
        data={data}
        asOf="2026-12-04"
        retentionTotal={50_000}
        retentionCount={2}
        retentionLoading={false}
      />
    );

    expect(screen.getByText('Total hutang')).toBeInTheDocument();
    expect(screen.getByText('Lewat jatuh tempo')).toBeInTheDocument();
    expect(screen.getByText('Jatuh tempo 7 hari')).toBeInTheDocument();
    expect(screen.getByText('Hutang retensi')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
