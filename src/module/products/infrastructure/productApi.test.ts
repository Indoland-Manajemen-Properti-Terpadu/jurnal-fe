import { beforeEach, describe, expect, it, vi } from 'vitest';
import { API_ACCOUNT } from '@/lib/http/endpoints';
import { toInitialValues } from '@/module/products/domain/productRules';
import { fetchProductAccountCategories, updateProduct } from './productApi';

const http = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }));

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

describe('updateProduct units', () => {
  const save = async (salesUnit: string | null) => {
    http.put.mockResolvedValue({ data: { data: { id: 'p1', name: 'A' } } });
    const values = toInitialValues();
    await updateProduct('p1', {
      ...values,
      name: 'A',
      unit: 'pcs',
      buyingInfo: { ...values.buyingInfo, unitId: 'box' },
      sellingInfo: { ...values.sellingInfo, unitId: salesUnit },
    });
    return http.put.mock.lastCall?.[1] as FormData;
  };

  it('sends the sales and purchase unit beside the base unit', async () => {
    const form = await save('pack');

    expect(form.get('unit')).toBe('pcs');
    expect(form.get('buyingInfo[unit]')).toBe('box');
    expect(form.get('sellingInfo[unit]')).toBe('pack');
  });

  it('sends the base unit for a section that has no unit of its own', async () => {
    const form = await save(null);

    expect(form.get('sellingInfo[unit]')).toBe('pcs');
  });
});
