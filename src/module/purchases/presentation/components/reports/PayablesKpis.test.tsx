import { render, screen, userEvent } from '@test-utils';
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
  it('opens overdue details when the overdue summary is activated', async () => {
    const onAgeChange = vi.fn();
    render(
      <PayablesKpis
        data={data}
        asOf="2026-12-04"
        retentionTotal={50_000}
        retentionCount={2}
        retentionLoading={false}
        activeAge="all"
        onAgeChange={onAgeChange}
        onOpenRetention={vi.fn()}
      />
    );

    await userEvent.click(screen.getByRole('button', { name: /sudah jatuh tempo/i }));
    expect(onAgeChange).toHaveBeenCalledWith('overdue');
  });

  it('opens retention details from the retention summary', async () => {
    const onOpenRetention = vi.fn();
    render(
      <PayablesKpis
        data={data}
        asOf="2026-12-04"
        retentionTotal={50_000}
        retentionCount={2}
        retentionLoading={false}
        activeAge="all"
        onAgeChange={vi.fn()}
        onOpenRetention={onOpenRetention}
      />
    );

    await userEvent.click(screen.getByRole('button', { name: /hutang retensi/i }));
    expect(onOpenRetention).toHaveBeenCalledTimes(1);
  });
});
