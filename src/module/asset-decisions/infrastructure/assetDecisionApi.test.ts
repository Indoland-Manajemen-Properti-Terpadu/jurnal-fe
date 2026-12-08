import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchAssetDecisionCount } from './assetDecisionApi';

const http = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/lib/http/apiClient', () => ({ default: http }));

describe('fetchAssetDecisionCount', () => {
  beforeEach(() => {
    http.get.mockReset();
  });

  it('counts only the pending reports the user can decide', async () => {
    http.get.mockResolvedValue({
      data: {
        data: {
          data: [{ canDecide: true }, { canDecide: false }, { canDecide: true }],
          totalPages: 1,
        },
      },
    });
    expect(await fetchAssetDecisionCount()).toBe(2);
    expect(await fetchAssetDecisionCount(true)).toBe(3);
    expect(http.get).toHaveBeenCalledWith('/v1/asset-reports', {
      params: { page: 1, limit: 100, status: 'PENDING_APPROVAL' },
      adapter: 'fetch',
      fetchOptions: { cache: 'no-store' },
    });
  });

  it('checks later pages when the first page has decisions for another role', async () => {
    http.get
      .mockResolvedValueOnce({
        data: { data: { data: [{ canDecide: false }], totalPages: 2 } },
      })
      .mockResolvedValueOnce({ data: { data: { data: [{ canDecide: true }], totalPages: 2 } } });

    expect(await fetchAssetDecisionCount()).toBe(1);
    expect(http.get).toHaveBeenNthCalledWith(2, '/v1/asset-reports', {
      params: { page: 2, limit: 100, status: 'PENDING_APPROVAL' },
      adapter: 'fetch',
      fetchOptions: { cache: 'no-store' },
    });
  });

  it('reads an empty answer as zero', async () => {
    http.get.mockResolvedValue({ data: { data: { data: [], totalPages: 1 } } });
    expect(await fetchAssetDecisionCount()).toBe(0);
  });
});
