import { render, screen } from '@test-utils';
import { MemoryRouter } from 'react-router-dom';
import type {
  PayablesAging,
  PayableInvoice,
  PurchaseBill,
} from '@/module/purchases/domain/purchaseDocuments';
import { PayableBillsTable } from './PayableBillsTable';

const invoice: PayableInvoice = {
  id: 'bill-1',
  vendorId: 'vendor-1',
  transactionNumber: 'FKT/2026/12/0001',
  vendorInvoiceNumber: 'INV-001',
  vendorName: 'PT Contoh',
  dueDate: '2026-12-11',
  daysOverdue: 0,
  agingBucket: 'current',
  remainingAmount: 1_500,
};

const data: PayablesAging = {
  asOf: '2026-12-04',
  precision: 0,
  rows: [],
  totals: {
    billCount: 1,
    totalRemaining: 1_500,
    current: 1_500,
    days1to30: 0,
    days31to60: 0,
    days61to90: 0,
    over90: 0,
  },
  invoices: [invoice],
};

const bill = {
  id: 'bill-1',
  number: 'FKT/2026/12/0001',
  date: '2026-12-01',
  dueDate: '2026-12-11',
  vendor: { id: 'vendor-1', name: 'PT Contoh' },
  total: 2_000,
  paidAmount: 500,
  remainingAmount: 1_500,
  displayStatusLabel: 'Belum Lunas',
} as PurchaseBill;

describe('PayableBillsTable', () => {
  it('shows invoice total, paid amount, remaining balance and payment status from the bill', () => {
    render(
      <MemoryRouter>
        <PayableBillsTable
          data={data}
          invoices={[invoice]}
          bills={[bill]}
          isLoading={false}
          isError={false}
          canReadBills
          onRetry={vi.fn()}
          page={1}
          pageCount={1}
          total={1}
          onPageChange={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.getByRole('columnheader', { name: 'No. Faktur' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Penerima' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Tanggal' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Total' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Dibayar' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Pembayaran' })).toBeInTheDocument();
    expect(screen.getByText('Belum Lunas')).toBeInTheDocument();
    expect(screen.getByText(/2\.000/)).toBeInTheDocument();
    expect(screen.getAllByText(/500/)).toHaveLength(2);
  });

  it('explains when the report omits invoice rows instead of showing a zero-bill state', () => {
    const reportWithoutInvoiceRows = { ...data, invoices: undefined };

    render(
      <MemoryRouter>
        <PayableBillsTable
          data={reportWithoutInvoiceRows}
          isLoading={false}
          isError={false}
          canReadBills={false}
          onRetry={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.getByText(/Layanan tidak menyertakan rincian faktur/i)).toBeInTheDocument();
    expect(screen.queryByText('Tidak ada hutang')).not.toBeInTheDocument();
  });

  it('explains when document permissions hide invoice totals and payment status', () => {
    render(
      <MemoryRouter>
        <PayableBillsTable
          data={data}
          invoices={[invoice]}
          isLoading={false}
          isError={false}
          canReadBills={false}
          onRetry={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.getByText(/Peran Anda tidak dapat membaca dokumen faktur/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: invoice.transactionNumber })).not.toBeInTheDocument();
  });
});
