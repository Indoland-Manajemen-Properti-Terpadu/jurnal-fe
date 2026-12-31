import { vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, userEvent } from '@test-utils';
import type { AgingReport } from '@/module/reports/domain/agingReport.types';
import { agingReportApi } from '@/module/reports/infrastructure/agingReportApi';
import { AgingReconciliation } from './AgingReconciliation';

vi.mock('@/module/reports/infrastructure/agingReportApi', () => ({
  agingReportApi: { getReport: vi.fn() },
}));
const getReport = vi.mocked(agingReportApi.getReport);

const summary = {
  asOf: '2026-12-30',
  warnings: [],
  reconciliation: {
    scope: 'site',
    invoiceBalance: 160,
    ledgerBalance: 100,
    difference: 60,
    status: 'DIFFERENCE',
    accounts: [{ id: 'ar', accountNumber: '1-10101', name: 'Piutang IPL' }],
  },
} as unknown as AgingReport;
const full = {
  ...summary,
  warnings: ['Dokumen legacy tanpa jurnal'],
  reconciliation: {
    ...summary.reconciliation,
    journals: [
      {
        journalId: 'j1',
        transactionNumber: 'JV-9052',
        transactionDate: '2026-11-10T00:00:00.000Z',
        amount: 60,
        accounts: [],
      },
    ],
  },
} as unknown as AgingReport;

const show = (report: AgingReport) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter>
        <AgingReconciliation report={report} kind="receivable" canViewLedger money={String} />
      </MemoryRouter>
    </QueryClientProvider>
  );
const open = () =>
  userEvent.click(screen.getByRole('button', { name: /rekonsiliasi|reconciliation/i }));

describe('AgingReconciliation', () => {
  beforeEach(() => {
    getReport.mockReset();
  });

  it('reads the journals and warnings only when the detail opens', async () => {
    getReport.mockResolvedValue(full);
    show(summary);
    expect(getReport).not.toHaveBeenCalled();
    await open();
    expect(await screen.findByText('JV-9052')).toBeInTheDocument();
    expect(screen.getByText('10/11/2026')).toBeInTheDocument();
    expect(screen.getByText('Dokumen legacy tanpa jurnal')).toBeInTheDocument();
    expect(getReport).toHaveBeenCalledWith(
      { kind: 'receivable', asOf: '2026-12-30', groupBy: 'party', detail: 'full' },
      expect.anything()
    );
  });

  it('shows the totals and a retry when the detail cannot be read', async () => {
    getReport.mockRejectedValueOnce(new Error('Server sibuk')).mockResolvedValueOnce(full);
    show(summary);
    await open();
    expect(await screen.findByText('Server sibuk')).toBeInTheDocument();
    expect(screen.getByText('160')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /coba lagi|retry/i }));
    expect(await screen.findByText('JV-9052')).toBeInTheDocument();
  });

  it('uses the detail a full report already has', async () => {
    show(full);
    await open();
    expect(await screen.findByText('JV-9052')).toBeInTheDocument();
    expect(getReport).not.toHaveBeenCalled();
  });
});
