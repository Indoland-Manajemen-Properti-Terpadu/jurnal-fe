import { beforeEach, describe, expect, it, vi } from 'vitest';
import { API_ACCOUNT } from '@/lib/http/endpoints';
import { fetchProductAccountCategories } from './productApi';

const http = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock('@/lib/http/apiClient', () => ({ default: http }));

describe('fetchProductAccountCategories', () => {
  beforeEach(() => http.get.mockReset());

  it('reads archived COA labels and inherits a parent category for children', async () => {
    http.get.mockResolvedValue({
      data: {
        results: [
          {
            id: 'parent',
            name: 'Persediaan',
            category: { categoryID: 'PSD' },
            subAccount: [
              { id: 'child', accountNumber: '1-1001', name: 'Stok Barang' },
              { id: 'other', name: 'Aset Lain', categoryID: 'AT' },
            ],
          },
        ],
      },
    });

    await expect(fetchProductAccountCategories()).resolves.toEqual([
      {
        id: 'parent',
        label: 'Persediaan',
        categoryID: 'PSD',
      },
      {
        id: 'child',
        label: '1-1001 · Stok Barang',
        categoryID: 'PSD',
      },
      {
        id: 'other',
        label: 'Aset Lain',
        categoryID: 'AT',
      },
    ]);
    expect(http.get).toHaveBeenCalledWith(API_ACCOUNT.GET_ALL_ACCOUNT, {
      params: { showArchived: 1 },
    });
  });

  it('rejects a malformed COA response', async () => {
    http.get.mockResolvedValue({ data: { results: null } });
    await expect(fetchProductAccountCategories()).rejects.toThrow(
      'Invalid chart of accounts response.'
    );
  });
});
