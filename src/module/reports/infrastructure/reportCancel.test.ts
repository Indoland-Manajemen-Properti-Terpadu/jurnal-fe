import { CanceledError } from 'axios';
import { notifications } from '@mantine/notifications';
import apiClient from '@/lib/http/apiClient';
import { balanceSheetApi } from './balanceSheetApi';
import { exportReport } from './exportReport';
import { generalLedgerApi } from './generalLedgerApi';
import { isRequestCanceled } from './requestCancel';

vi.mock('@/lib/http/apiClient', () => ({ default: { get: vi.fn() } }));
vi.mock('@mantine/notifications', () => ({ notifications: { show: vi.fn() } }));

const get = vi.mocked(apiClient.get);
const period = { startDate: '2026-11-01', endDate: '2026-11-05' };

describe('aborting a report request', () => {
  beforeEach(() => {
    get.mockReset();
    vi.mocked(notifications.show).mockReset();
  });

  it('recognises an aborted request', () => {
    expect(isRequestCanceled(new CanceledError())).toBe(true);
    expect(isRequestCanceled(new Error('boom'))).toBe(false);
  });

  it('passes the signal to the balance sheet export and does not start the legacy request when aborted', async () => {
    get.mockRejectedValueOnce(new CanceledError());
    const controller = new AbortController();

    await expect(
      balanceSheetApi.exportReport(period, 'pdf', controller.signal)
    ).rejects.toBeInstanceOf(CanceledError);
    expect(get).toHaveBeenCalledTimes(1);
    expect(get.mock.calls[0][1]).toMatchObject({ signal: controller.signal });
  });

  it('does not substitute the legacy export when the PRO-162 export fails', async () => {
    get.mockRejectedValueOnce(new Error('500'));

    await expect(
      balanceSheetApi.exportReport(period, 'pdf', new AbortController().signal)
    ).rejects.toThrow('500');
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('exports the same period, comparison, and display selection as the balance sheet view', async () => {
    get.mockResolvedValueOnce({ data: new Blob(['x']) });
    await balanceSheetApi.exportReport(
      { ...period, comparePeriod: { startDate: '2026-10-01', endDate: '2026-10-05' } },
      'xlsx',
      undefined,
      { summary: true, showZero: false }
    );
    expect(get).toHaveBeenCalledWith(
      '/v1/reports/balance-sheet/export/xlsx',
      expect.objectContaining({
        params: {
          startDate: '2026-11-01',
          endDate: '2026-11-05',
          compare: 'custom',
          compareStartDate: '2026-10-01',
          compareEndDate: '2026-10-05',
          summary: true,
          showZero: false,
        },
      })
    );
  });

  it('keeps warnings from a separately requested comparison snapshot', async () => {
    get
      .mockResolvedValueOnce({
        data: {
          data: {
            endDate: '2026-11-05',
            assets: { currentAssets: [] },
            warnings: [],
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          data: {
            endDate: '2026-10-05',
            assets: { currentAssets: [] },
            warnings: [
              {
                accountNumber: '1-99999',
                accountName: 'Unmapped',
                date: '2026-10-05',
                balance: -0.25,
                status: 'Periksa akun',
              },
            ],
          },
        },
      });

    const report = await balanceSheetApi.getReport({
      ...period,
      comparePeriod: { startDate: '2026-10-01', endDate: '2026-10-05' },
    });

    expect(report.warnings).toEqual([
      {
        accountNumber: '1-99999',
        accountName: 'Unmapped',
        date: '2026-10-05',
        period: 'comparison',
        balance: -0.25,
        status: 'Periksa akun',
      },
    ]);
    expect(get.mock.calls.map((call) => call[1]?.params)).toEqual([
      { startDate: '2026-11-01', endDate: '2026-11-05', showZero: true },
      { startDate: '2026-10-01', endDate: '2026-10-05', showZero: true },
    ]);
  });

  it('does not wrap an aborted ledger request in an error message', async () => {
    get.mockRejectedValueOnce(new CanceledError());
    await expect(generalLedgerApi.getReport(period)).rejects.toBeInstanceOf(CanceledError);
    get.mockRejectedValueOnce(new CanceledError());
    await expect(generalLedgerApi.exportReport(period, 'pdf')).rejects.toBeInstanceOf(
      CanceledError
    );
  });

  it('shows no failure message when a download is aborted', async () => {
    get.mockRejectedValueOnce(new CanceledError());
    await exportReport({
      url: '/x',
      fromDate: '2026-11-01',
      toDate: '2026-11-05',
      type: 'pdf',
      filenamePrefix: 'X',
      signal: new AbortController().signal,
    });
    expect(notifications.show).not.toHaveBeenCalled();
  });

  it('still shows a failure message when a download fails', async () => {
    get.mockRejectedValueOnce(new Error('500'));
    await exportReport({
      url: '/x',
      fromDate: '2026-11-01',
      toDate: '2026-11-05',
      type: 'pdf',
      filenamePrefix: 'X',
    });
    expect(notifications.show).toHaveBeenCalledOnce();
  });
});
