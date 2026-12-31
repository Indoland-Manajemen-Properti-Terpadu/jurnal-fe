import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { fireEvent, render, screen, userEvent, waitFor } from '@test-utils';
import type {
  AgingKind,
  AgingOverview,
  AgingRowsPage,
} from '@/module/reports/domain/agingReport.types';
import { agingReportApi } from '@/module/reports/infrastructure/agingReportApi';
import { saveBlob } from '@/module/reports/infrastructure/saveBlob';
import AgingReportPage from './AgingReportPage';

vi.mock('@/components/AppShellLayout', () => ({
  AppShellLayout: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('@/module/user-management', () => ({
  useMyGrants: () => ({ can: () => true, isReady: true }),
}));
vi.mock('@/module/reports/infrastructure/saveBlob', () => ({ saveBlob: vi.fn() }));
vi.mock('@/module/reports/infrastructure/agingReportApi', () => ({
  agingReportApi: {
    getOverview: vi.fn(),
    getRows: vi.fn(),
    getInvoices: vi.fn(),
    getFile: vi.fn(),
    startExport: vi.fn(),
    getExportFile: vi.fn(),
  },
}));
vi.mock('@/module/reports/domain/agingPeriod', async (original) => ({
  ...(await original<typeof import('@/module/reports/domain/agingPeriod')>()),
  jakartaToday: () => '2026-12-31',
}));
const api = vi.mocked(agingReportApi);

const zero = { current: 0, days1to30: 0, days31to60: 0, days61to90: 0, over90: 0, total: 0 };
const bucket = (amount: number, count: number) => ({ amount, count });
const overview = (asOf: string, invoiceCount = 3): AgingOverview => ({
  kind: 'receivable',
  asOf,
  precision: 0,
  summary: {
    total: 100,
    invoiceCount,
    partyCount: 2,
    overdue: { amount: 60, count: 1 },
    over90: { amount: 60, count: 1, percent: 60 },
  },
  aging: {
    current: bucket(40, 2),
    days1to30: bucket(0, 0),
    days31to60: bucket(0, 0),
    days61to90: bucket(0, 0),
    over90: bucket(60, 1),
  },
  reconciliation: {
    scope: 'site',
    invoiceBalance: 100,
    ledgerBalance: 100,
    difference: 0,
    status: 'MATCHED',
    accounts: [],
  },
  outsideAging: [],
});
const rows = (page: number): AgingRowsPage => ({
  asOf: '2026-12-31',
  precision: 0,
  rows: [{ id: `c${page}`, name: `Unit ${page}`, party: null, invoiceCount: 1, ...zero }],
  totals: zero,
  percentages: zero,
  pagination: { page, limit: 50, total: 120, totalPages: 3 },
});

const Search = () => <output>{useLocation().search}</output>;
const show = (path = '/', kind: AgingKind = 'receivable') =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter initialEntries={[path]}>
        <AgingReportPage kind={kind} />
        <Search />
      </MemoryRouter>
    </QueryClientProvider>
  );
const dateField = () => screen.getByRole('textbox', { name: 'Per tanggal' });
const askedDates = () => api.getOverview.mock.calls.map(([{ asOf }]) => asOf);

describe('AgingReportPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.getOverview.mockImplementation(async ({ asOf }) => overview(asOf));
    api.getRows.mockImplementation(async (_, page) => rows(page));
  });

  it('opens on this month, calculated for today', async () => {
    show();
    expect(await screen.findByText('Per 31 Des 2026')).toBeInTheDocument();
    expect(dateField()).toHaveValue('31/12/2026');
    expect(askedDates()).toEqual(['2026-12-31']);
  });

  it.each(['receivable', 'payable'] as const)(
    'asks once for a typed %s date, read as day first',
    async (kind) => {
      show('/', kind);
      await screen.findByText('Per 31 Des 2026');
      await userEvent.clear(dateField());
      await userEvent.type(dateField(), '05/11/2026');
      expect(await screen.findByText('Per 5 Nov 2026')).toBeInTheDocument();
      expect(askedDates()).toEqual(['2026-12-31', '2026-11-05']);
      expect(screen.getByRole('textbox', { name: 'Periode' })).toHaveValue('Tanggal lain');
    }
  );

  it('explains an empty or future date and stays on the last valid one', async () => {
    show('/?asOf=2026-11-30');
    await screen.findByText('Per 30 Nov 2026');
    await userEvent.clear(dateField());
    expect(screen.getByText('Isi tanggalnya')).toBeInTheDocument();
    await userEvent.type(dateField(), '01/01/2027');
    expect(screen.getByText('Tanggal tidak boleh setelah hari ini')).toBeInTheDocument();
    await userEvent.clear(dateField());
    await userEvent.type(dateField(), '05/11/0202');
    expect(screen.getByText('Per 30 Nov 2026')).toBeInTheDocument();
    expect(askedDates()).toEqual(['2026-11-30']);
  });

  it('cancels the running request and shows the last choice, keeping the old figures meanwhile', async () => {
    show();
    await screen.findByText('Per 31 Des 2026');
    const answers: Record<string, () => void> = {};
    api.getOverview.mockImplementation(
      ({ asOf }) =>
        new Promise((resolve) => {
          answers[asOf] = () => resolve(overview(asOf));
        })
    );
    const choose = async (name: string) => {
      await userEvent.click(screen.getByRole('textbox', { name: 'Periode' }));
      await userEvent.click(await screen.findByRole('option', { name, hidden: true }));
    };
    await choose('Bulan lalu');
    expect(screen.getByText('Menghitung per 30 Nov 2026…')).toBeInTheDocument();
    expect(screen.getByText('Total piutang')).toBeInTheDocument();
    await choose('Tahun lalu');
    expect(api.getOverview.mock.calls[1][1]?.aborted).toBe(true);
    answers['2025-12-31']();
    answers['2026-11-30']();
    expect(await screen.findByText('Per 31 Des 2025')).toBeInTheDocument();
    expect(screen.queryByText(/30 Nov 2026/)).not.toBeInTheDocument();
  });

  it('marks the figures of a reopened date until they are read again', async () => {
    show();
    await screen.findByText('Per 31 Des 2026');
    const choose = async (name: string) => {
      await userEvent.click(screen.getByRole('textbox', { name: 'Periode' }));
      await userEvent.click(await screen.findByRole('option', { name, hidden: true }));
    };
    await choose('Bulan lalu');
    await screen.findByText('Per 30 Nov 2026');
    let answer = () => {};
    api.getOverview.mockImplementation(
      ({ asOf }) =>
        new Promise((resolve) => {
          answer = () => resolve(overview(asOf, 2));
        })
    );
    await choose('Bulan ini');
    expect(screen.getByText('Menghitung per 31 Des 2026…')).toBeInTheDocument();
    answer();
    expect(await screen.findByText('Per 31 Des 2026')).toBeInTheDocument();
    expect(screen.getAllByText('2 faktur').length).toBeGreaterThan(0);
  });

  it('narrows by bucket and settled search, and starts again on the first page', async () => {
    show();
    await screen.findByText('Unit 1');
    expect(screen.getByText('Rekonsiliasi buku besar')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '2' }));
    await screen.findByText('Unit 2');
    await userEvent.click(screen.getByRole('button', { name: /> 90 hari/ }));
    await screen.findByText('Unit 1');
    expect(api.getRows).toHaveBeenLastCalledWith(
      expect.objectContaining({ bucket: 'over90' }),
      1,
      expect.anything()
    );
    // The ledger check is of the whole report, so it does not stand under a narrowed table.
    expect(screen.queryByText('Rekonsiliasi buku besar')).not.toBeInTheDocument();
    const before = api.getRows.mock.calls.length;
    await userEvent.type(screen.getByRole('textbox', { name: 'Cari' }), 'AAG');
    await waitFor(() =>
      expect(api.getRows).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'AAG', bucket: 'over90' }),
        1,
        expect.anything()
      )
    );
    expect(api.getRows).toHaveBeenCalledTimes(before + 1);
    expect(askedDates()).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Hapus saringan > 90 hari' }));
    expect(screen.getByRole('button', { name: /^> 90 hari/ })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
  });

  const exportCsv = async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Ekspor' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: /CSV/, hidden: true }));
  };

  it('downloads a small export at once and prepares a large one in the background', async () => {
    const file = { blob: new Blob(['x']), filename: 'umur-piutang.csv' };
    api.getFile.mockResolvedValue(file);
    const { unmount } = show();
    await screen.findByText('Per 31 Des 2026');
    await exportCsv();
    await waitFor(() => expect(saveBlob).toHaveBeenCalledWith(file.blob, file.filename));
    unmount();

    api.getOverview.mockImplementation(async ({ asOf }) => overview(asOf, 3254));
    show('/?asOf=2026-11-30');
    await screen.findByText('Per 30 Nov 2026');
    await exportCsv();
    await waitFor(() =>
      expect(api.startExport).toHaveBeenCalledWith(
        { kind: 'receivable', asOf: '2026-11-30' },
        'csv'
      )
    );
    expect(api.getFile).toHaveBeenCalledTimes(1);
  });

  it('downloads the file a notification links to, once', async () => {
    const file = { blob: new Blob(['x']), filename: 'umur-piutang.pdf' };
    api.getExportFile.mockResolvedValue(file);
    show('/?export=e1&asOf=2026-11-30');
    await waitFor(() => expect(saveBlob).toHaveBeenCalledWith(file.blob, file.filename));
    expect(api.getExportFile).toHaveBeenCalledTimes(1);
    expect(screen.getByText('?asOf=2026-11-30')).toBeInTheDocument();
  });
});
