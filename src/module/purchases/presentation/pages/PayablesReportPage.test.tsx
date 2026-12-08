import { fireEvent, render, screen } from '@test-utils';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import type { PayablesAging } from '@/module/purchases/domain/purchaseDocuments';
import type { RetentionReport } from '@/module/purchases/domain/retention';
import PayablesReportPage from './PayablesReportPage';

const hooks = vi.hoisted(() => ({
  access: vi.fn(),
  payables: vi.fn(),
  retention: vi.fn(),
  bills: vi.fn(),
  credits: vi.fn(),
}));

vi.mock('@/module/purchases/presentation/hooks/usePurchaseAccess', () => ({
  usePurchaseAccess: hooks.access,
}));
vi.mock('@/module/purchases/presentation/components/reports/usePayablesReport', () => ({
  usePayablesReport: hooks.payables,
}));
vi.mock('@/module/purchases/presentation/hooks/useRetention', () => ({
  useRetentionReport: hooks.retention,
}));
vi.mock('@/module/purchases/presentation/hooks/usePurchaseQueries', () => ({
  useBillsById: hooks.bills,
  useVendorCredits: hooks.credits,
}));
vi.mock('@/module/purchases/presentation/hooks/usePayablesReconciliation', () => ({
  usePayablesReconciliation: () => ({
    allowed: false,
    accessLoading: false,
    accessError: false,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));
vi.mock('@/module/purchases/presentation/components/shared/LookupSelects', () => ({
  SupplierSelect: () => null,
}));
vi.mock('@/module/purchases/presentation/components/shared/PageFrame', () => ({
  PageFrame: ({ children, title }: { children: ReactNode; title: string }) => (
    <main>
      <h1>{title}</h1>
      {children}
    </main>
  ),
}));
vi.mock('@/module/purchases/presentation/components/requests/StateFrame', () => ({
  StateFrame: ({ kind }: { kind: string }) => <div>{kind}</div>,
}));
vi.mock('@/module/purchases/infrastructure/purchaseApi', () => ({
  downloadPayablesExcel: vi.fn(),
}));

const data: PayablesAging = {
  asOf: '2026-12-04',
  precision: 0,
  rows: [
    {
      vendorId: 'vendor-a',
      vendorName: 'PT Alfa',
      billCount: 1,
      totalRemaining: 500,
      current: 500,
      days1to30: 0,
      days31to60: 0,
      days61to90: 0,
      over90: 0,
    },
    {
      vendorId: 'vendor-b',
      vendorName: 'PT Beta',
      billCount: 1,
      totalRemaining: 800,
      current: 0,
      days1to30: 800,
      days31to60: 0,
      days61to90: 0,
      over90: 0,
    },
  ],
  totals: {
    billCount: 2,
    totalRemaining: 1300,
    current: 500,
    days1to30: 800,
    days31to60: 0,
    days61to90: 0,
    over90: 0,
  },
  invoices: [
    {
      id: 'bill-a',
      vendorId: 'vendor-a',
      transactionNumber: 'BILL-A',
      vendorInvoiceNumber: 'INV-A',
      vendorName: 'PT Alfa',
      dueDate: '2026-12-08',
      daysOverdue: 0,
      agingBucket: 'current',
      remainingAmount: 500,
    },
    {
      id: 'bill-b',
      vendorId: 'vendor-b',
      transactionNumber: 'BILL-B',
      vendorInvoiceNumber: 'INV-B',
      vendorName: 'PT Beta',
      dueDate: '2026-11-28',
      daysOverdue: 6,
      agingBucket: 'days1to30',
      remainingAmount: 800,
    },
  ],
};

const retentionData: RetentionReport = {
  total: 100,
  count: 1,
  maintenanceCount: 1,
  releasableCount: 0,
  rows: [
    {
      purchaseOrderId: 'order-a',
      number: 'SPK-A',
      vendorName: 'PT Alfa',
      isService: true,
      status: 'MAINTENANCE',
      percent: 5,
      maintenanceDuration: 12,
      maintenanceUnit: 'month',
      total: 2000,
      held: 100,
      released: 0,
      balance: 100,
      state: 'HELD',
      stateLabel: 'Ditahan',
      maintenanceFrom: '2026-01-01',
      releasableFrom: '2027-01-01',
      reminderDate: null,
      daysLeft: 28,
      releaseBillId: null,
    },
  ],
};

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/purchases/reports/payables']}>
      <PayablesReportPage />
    </MemoryRouter>
  );

describe('PayablesReportPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    hooks.access.mockReturnValue({ isLoading: false, can: () => true });
    hooks.payables.mockReturnValue({
      data,
      isLoading: false,
      isFetching: false,
      isError: false,
      refetch: vi.fn(),
    });
    hooks.retention.mockReturnValue({
      data: retentionData,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    });
    hooks.bills.mockReturnValue({ items: [], isLoading: false, isError: false, refetch: vi.fn() });
    hooks.credits.mockReturnValue({ data: { lines: [], total: 0 }, isLoading: false });
  });

  it('filters vendors and invoices from the same search control', () => {
    renderPage();

    fireEvent.change(screen.getByPlaceholderText('Cari vendor atau faktur'), {
      target: { value: 'Alfa' },
    });
    fireEvent.click(screen.getByText('Per Faktur (1)'));

    expect(screen.getByRole('link', { name: 'BILL-A' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'BILL-B' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'PT Beta' })).not.toBeInTheDocument();
  });

  it('opens the retention tab from its KPI and lists retention rows', () => {
    renderPage();

    fireEvent.click(screen.getByRole('tab', { name: /retensi/i }));

    expect(screen.getByRole('link', { name: 'SPK-A' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'BILL-A' })).not.toBeInTheDocument();
  });
});
