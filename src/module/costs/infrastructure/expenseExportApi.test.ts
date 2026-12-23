import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from '@/lib/http/apiClient';
import { exportExpenseDetail, exportExpenseList } from './expenseExportApi';

vi.mock('@/lib/http/apiClient', () => ({ default: { get: vi.fn() } }));

const get = vi.mocked(apiClient.get);

describe('expense exports', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('passes the list filters to the server without a page limit', async () => {
    const file = new Blob(['csv']);
    get.mockResolvedValue({ data: file } as Awaited<ReturnType<typeof get>>);

    await expect(
      exportExpenseList('csv', {
        page: 2,
        limit: 10,
        search: 'cleaning',
        status: 'pending_verification',
        tag: 'tag-1',
        bookedThisMonth: true,
      })
    ).resolves.toBe(file);
    expect(get).toHaveBeenCalledWith('/v1/purchase-bills/expenses/export', {
      params: {
        search: 'cleaning',
        status: 'pending_verification',
        tag: 'tag-1',
        bookedThisMonth: true,
        format: 'csv',
      },
      responseType: 'blob',
      timeout: 120_000,
    });
  });

  it('exports only the requested detail ID', async () => {
    get.mockResolvedValue({ data: new Blob(['pdf']) } as Awaited<ReturnType<typeof get>>);

    await exportExpenseDetail('expense-1', 'pdf');

    expect(get).toHaveBeenCalledWith('/v1/purchase-bills/expenses/expense-1/export', {
      params: { format: 'pdf' },
      responseType: 'blob',
      timeout: 120_000,
    });
  });
});
