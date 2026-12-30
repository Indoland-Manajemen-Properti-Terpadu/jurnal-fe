import { vi } from 'vitest';
import apiClient from '@/lib/http/apiClient';
import { agingReportApi } from './agingReportApi';
import { ReportRequestError } from './reportRequest';

vi.mock('@/lib/http/apiClient', () => ({ default: { get: vi.fn() } }));

const get = vi.mocked(apiClient.get);
const filters = {
  kind: 'receivable' as const,
  asOf: '2026-09-30',
  groupBy: 'party' as const,
  search: '  AAG  ',
};

beforeEach(() => {
  get.mockReset();
});

describe('agingReportApi', () => {
  it('uses the as-of filters and preserves server totals, negative balances and site reconciliation', async () => {
    const data = {
      precision: 4,
      rows: [{ id: 'one', days31to60: -1500.1234 }],
      totals: { total: 100 },
      percentages: { total: 100 },
      reconciliation: {
        scope: 'site',
        ledgerBalance: 110,
        difference: -10,
        journals: [{ id: 'j1' }],
      },
    };
    get.mockResolvedValueOnce({ data: { data } });
    const report = await agingReportApi.getReport(filters);
    expect(get).toHaveBeenCalledWith('/v1/reports/receivable-aging', {
      params: { asOf: '2026-09-30', groupBy: 'party', search: 'AAG' },
      signal: undefined,
    });
    expect(report.totals.total).toBe(100);
    expect(report.rows[0].days31to60).toBe(-1500.1234);
    expect(report.reconciliation).toEqual(data.reconciliation);
  });

  it('normalizes structured warnings to readable messages', async () => {
    get.mockResolvedValueOnce({
      data: {
        data: {
          warnings: [
            { code: 'LEGACY', invoiceId: 'invoice-1', message: 'Periksa dokumen legacy.' },
            'Pesan lama',
          ],
        },
      },
    });
    expect((await agingReportApi.getReport(filters)).warnings).toEqual([
      'Periksa dokumen legacy.',
      'Pesan lama',
    ]);
  });

  it('asks for the summary, which has no warnings or reconciliation journals', async () => {
    get.mockResolvedValueOnce({ data: { data: { reconciliation: { difference: 0 } } } });
    const report = await agingReportApi.getReport({ ...filters, search: '', detail: 'summary' });
    expect(get.mock.calls[0][1]?.params).toEqual({
      asOf: '2026-09-30',
      groupBy: 'party',
      detail: 'summary',
    });
    expect(report.warnings).toEqual([]);
  });

  it('uses the payable print route and keeps the server filename', async () => {
    get.mockResolvedValueOnce({
      data: new Blob(['pdf']),
      headers: { 'content-disposition': 'inline; filename="payable-aging.pdf"' },
    });
    const result = await agingReportApi.getFile(
      { kind: 'payable', asOf: '2026-11-04', groupBy: 'invoice' },
      'print'
    );
    expect(get).toHaveBeenCalledWith('/v1/reports/payable-aging/print', {
      params: { asOf: '2026-11-04' },
      responseType: 'blob',
    });
    expect(result.filename).toBe('payable-aging.pdf');
  });

  it.each(['pdf', 'xlsx', 'csv'] as const)(
    'exports the whole report on the chosen date as %s',
    async (type) => {
      get.mockResolvedValueOnce({
        data: new Blob([type]),
        headers: { 'content-disposition': `attachment; filename="aging.${type}"` },
      });
      const result = await agingReportApi.getFile(filters, type);
      expect(get).toHaveBeenCalledWith(`/v1/reports/receivable-aging/export/${type}`, {
        params: { asOf: '2026-09-30' },
        responseType: 'blob',
      });
      expect(result.filename).toBe(`aging.${type}`);
    }
  );

  it('preserves 404 for an undeployed route', async () => {
    get.mockRejectedValueOnce(
      Object.assign(new Error('missing'), {
        isAxiosError: true,
        response: { status: 404, data: { message: 'Not found' } },
      })
    );
    const error = await agingReportApi.getReport(filters).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ReportRequestError);
    expect((error as ReportRequestError).status).toBe(404);
  });
});
