import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { render, screen, userEvent } from '@test-utils';
import type { AgingInvoice, AgingRowsPage } from '@/module/reports/domain/agingReport.types';
import { agingReportApi } from '@/module/reports/infrastructure/agingReportApi';
import { AgingReportTable } from './AgingReportTable';

vi.mock('@/module/reports/infrastructure/agingReportApi', () => ({
  agingReportApi: { getInvoices: vi.fn() },
}));
const getInvoices = vi.mocked(agingReportApi.getInvoices);

const amounts = { current: 0, days1to30: 0, days31to60: -1500.1234, days61to90: 0, over90: 0 };
const invoice = {
  id: 'invoice-1',
  transactionNumber: 'INV-001',
  documentType: 'sale',
  transactionDate: '2026-08-01',
  dueDate: '2026-08-15',
  party: { id: 'contact-1', name: 'Contoh Pelanggan' },
  daysPastDue: 45,
  agingBucket: 'days31to60',
  remainingAmount: -1500.1234,
} as AgingInvoice;
const data: AgingRowsPage = {
  asOf: '2026-09-30',
  precision: 4,
  rows: [
    {
      id: 'contact-1',
      name: 'Contoh Pelanggan',
      party: { id: 'contact-1', name: 'Contoh Pelanggan' },
      invoiceCount: 1,
      ...amounts,
      total: -1500.1234,
    },
  ],
  totals: { ...amounts, total: -1500.1234 },
  percentages: { current: 0, days1to30: 0, days31to60: 100, days61to90: 0, over90: 0, total: 100 },
  pagination: { page: 2, limit: 50, total: 1082, totalPages: 22 },
};
const filters = {
  kind: 'receivable',
  asOf: '2026-09-30',
  groupBy: 'party',
  bucket: 'days31to60',
  search: 'contoh',
} as const;

const onToggle = vi.fn();
const onPageChange = vi.fn();
const show = (props: Partial<React.ComponentProps<typeof AgingReportTable>> = {}) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter>
        <AgingReportTable
          data={data}
          filters={filters}
          expanded={[]}
          onToggle={onToggle}
          onPageChange={onPageChange}
          {...props}
        />
      </MemoryRouter>
    </QueryClientProvider>
  );

describe('AgingReportTable', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('keeps signed server amounts and percentages, and opens a row by click or keyboard', async () => {
    show();
    expect(screen.getAllByText(/1\.500,1234/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('100%')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Contoh Pelanggan' })).toHaveAttribute(
      'href',
      '/contact/contact-1'
    );
    const row = screen.getByRole('button', { name: /Rincian Contoh Pelanggan/ });
    await userEvent.click(row.querySelector('td:last-child')!);
    expect(onToggle).toHaveBeenCalledWith('contact-1');
    row.focus();
    await userEvent.keyboard('{Enter}');
    expect(onToggle).toHaveBeenCalledTimes(2);
    expect(getInvoices).not.toHaveBeenCalled();
  });

  it('reads the invoices of an opened row under the same filters', async () => {
    getInvoices.mockRejectedValueOnce(new Error('Server sibuk')).mockResolvedValueOnce([invoice]);
    show({ expanded: ['contact-1'] });
    expect(await screen.findByText('Server sibuk')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Coba lagi' }));
    expect(await screen.findByRole('link', { name: 'INV-001' })).toHaveAttribute(
      'href',
      '/sales/invoice-1'
    );
    expect(screen.getByText('45 hari terlambat')).toBeInTheDocument();
    expect(getInvoices).toHaveBeenLastCalledWith(filters, 'contact-1', expect.anything());
  });

  it('states the range of the page and asks for another one', async () => {
    show();
    expect(screen.getByText('Menampilkan 51–51 dari 1.082 pelanggan')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '3' }));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('lists invoices flat with their customer', () => {
    show({
      filters: { ...filters, groupBy: 'invoice' },
      data: { ...data, rows: [{ ...data.rows[0], id: 'invoice-1', invoice }] },
    });
    expect(screen.getByRole('link', { name: 'INV-001' })).toBeInTheDocument();
    expect(screen.getByText(/Contoh Pelanggan ·/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Rincian/ })).not.toBeInTheDocument();
  });

  it('tells an empty search from a date without invoices', () => {
    const empty = {
      ...data,
      rows: [],
      pagination: { ...data.pagination, total: 0, totalPages: 0 },
    };
    const { unmount } = show({ data: empty });
    expect(screen.getByText(/faktur yang cocok$/)).toBeInTheDocument();
    unmount();
    show({ data: empty, filters: { ...filters, bucket: null, search: '' } });
    expect(screen.getByText(/faktur pada tanggal ini$/)).toBeInTheDocument();
  });
});
