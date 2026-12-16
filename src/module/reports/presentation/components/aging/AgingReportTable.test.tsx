import { MemoryRouter } from 'react-router-dom';
import { render, screen, userEvent } from '@test-utils';
import type { AgingReport } from '@/module/reports/domain/agingReport.types';
import { AgingReportTable } from './AgingReportTable';

const report = {
  precision: 4,
  rows: [
    {
      id: 'customer-1',
      name: 'Contoh Pelanggan',
      party: { id: 'contact-1', name: 'Contoh Pelanggan' },
      invoiceCount: 1,
      current: 0,
      days1to30: 0,
      days31to60: -1500.1234,
      days61to90: 0,
      over90: 0,
      total: -1500.1234,
      invoices: [
        {
          id: 'invoice-1',
          transactionNumber: 'INV-001',
          documentType: 'sale',
          transactionDate: '2026-08-01',
          dueDate: '2026-08-15',
          daysPastDue: 45,
          agingBucket: 'days31to60',
          remainingAmount: -1500.1234,
        },
      ],
    },
  ],
  totals: {
    current: 0,
    days1to30: 0,
    days31to60: -1500.1234,
    days61to90: 0,
    over90: 0,
    total: -1500.1234,
  },
  percentages: { current: 0, days1to30: 0, days31to60: 100, days61to90: 0, over90: 0, total: 100 },
} as AgingReport;

describe('AgingReportTable', () => {
  it('keeps signed server amounts and percentages, then opens the invoice detail in the same table', async () => {
    const onToggle = vi.fn();
    const { rerender } = render(
      <MemoryRouter>
        <AgingReportTable
          report={report}
          kind="receivable"
          groupBy="party"
          expanded={[]}
          onToggle={onToggle}
        />
      </MemoryRouter>
    );
    expect(screen.getAllByText(/1\.500,1234/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('100%')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Contoh Pelanggan' })).toHaveAttribute(
      'href',
      '/contact/contact-1'
    );
    const row = screen.getByRole('button', { name: /Rincian Contoh Pelanggan/ });
    await userEvent.click(row.querySelector('td:last-child')!);
    expect(onToggle).toHaveBeenCalledWith('customer-1');
    row.focus();
    await userEvent.keyboard('{Enter}');
    expect(onToggle).toHaveBeenCalledTimes(2);
    rerender(
      <MemoryRouter>
        <AgingReportTable
          report={report}
          kind="receivable"
          groupBy="party"
          expanded={['customer-1']}
          onToggle={onToggle}
        />
      </MemoryRouter>
    );
    expect(screen.getByRole('link', { name: 'INV-001' })).toHaveAttribute(
      'href',
      '/sales/invoice-1'
    );
    expect(screen.getByText('45 hari terlambat')).toBeInTheDocument();
  });
});
