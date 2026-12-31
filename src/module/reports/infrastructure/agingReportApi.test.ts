import { vi } from 'vitest';
import apiClient from '@/lib/http/apiClient';
import { agingReportApi } from './agingReportApi';
import { ReportRequestError } from './reportRequest';

vi.mock('@/lib/http/apiClient', () => ({ default: { get: vi.fn(), post: vi.fn() } }));

const get = vi.mocked(apiClient.get);
const post = vi.mocked(apiClient.post);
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
    const result = await agingReportApi.getFile({ kind: 'payable', asOf: '2026-11-04' }, 'print');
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

  it('asks for one table page and the invoices of a row with the same filters', async () => {
    get.mockResolvedValue({ data: { data: [] } });
    const table = { ...filters, bucket: 'over90' as const };
    await agingReportApi.getRows(table, 3);
    expect(get).toHaveBeenLastCalledWith('/v1/reports/receivable-aging/rows', {
      params: {
        asOf: '2026-09-30',
        groupBy: 'party',
        search: 'AAG',
        bucket: 'over90',
        page: 3,
        limit: 50,
      },
      signal: undefined,
    });
    await agingReportApi.getInvoices({ ...table, bucket: null, search: '' }, 'c1');
    expect(get).toHaveBeenLastCalledWith('/v1/reports/receivable-aging/invoices', {
      params: { asOf: '2026-09-30', groupBy: 'party', groupId: 'c1' },
      signal: undefined,
    });
  });

  it('starts a background export and downloads the finished file', async () => {
    post.mockResolvedValueOnce({ data: {} });
    await agingReportApi.startExport({ kind: 'payable', asOf: '2026-11-30' }, 'pdf');
    expect(post).toHaveBeenCalledWith('/v1/reports/payable-aging/exports', {
      asOf: '2026-11-30',
      format: 'pdf',
    });
    get.mockResolvedValueOnce({
      data: new Blob(['pdf']),
      headers: { 'content-disposition': 'attachment; filename="umur-hutang.pdf"' },
    });
    expect((await agingReportApi.getExportFile('payable', 'e1')).filename).toBe('umur-hutang.pdf');
    expect(get.mock.calls[0][0]).toBe('/v1/reports/payable-aging/exports/e1/file');
  });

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
