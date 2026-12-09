import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from '@/lib/http/apiClient';
import {
  fetchOpnameActionItems,
  fetchTransferActionItems,
  fetchWarehouseStockActionItems,
} from './inventoryActionItemsApi';

vi.mock('@/lib/http/apiClient', () => ({ default: { get: vi.fn() } }));

const get = vi.mocked(apiClient.get);
const noStoreRequest = {
  adapter: 'fetch',
  fetchOptions: { cache: 'no-store' },
};

describe('inventory action item APIs', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('loads all pending transfer pages and filters by canDecide', async () => {
    get
      .mockResolvedValueOnce({
        data: {
          data: {
            results: [
              {
                id: 'other',
                transactionNumber: 'PDH/other',
                transactionDate: '2026-11-30',
                status: 'PENDING_APPROVAL',
              },
              {
                id: 'allowed',
                transactionNumber: 'PDH/allowed',
                transactionDate: '2026-12-01',
                status: 'PENDING_APPROVAL',
                canDecide: true,
              },
            ],
            totalPages: 2,
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          data: {
            results: [
              {
                id: 'second-page',
                transactionNumber: 'PDH/second-page',
                transactionDate: '2026-12-02',
                status: 'PENDING_APPROVAL',
                canDecide: true,
              },
            ],
            totalPages: 2,
          },
        },
      });

    const items = await fetchTransferActionItems();

    expect(items.map((item) => item.id)).toEqual(['allowed', 'second-page']);
    expect(get).toHaveBeenNthCalledWith(1, '/v1/stock/transfers', {
      params: { status: 'PENDING_APPROVAL', page: 1, limit: 100 },
      ...noStoreRequest,
    });
    expect(get).toHaveBeenNthCalledWith(2, '/v1/stock/transfers', {
      params: { status: 'PENDING_APPROVAL', page: 2, limit: 100 },
      ...noStoreRequest,
    });
  });

  it('allows Super Admin to decide pending counts even when canDecide is false', async () => {
    get.mockResolvedValueOnce({
      data: {
        data: {
          results: [
            {
              id: 'o1',
              number: 'SO/2026/12/0001',
              status: 'pending_approval',
              date: '2026-12-01',
              submittedAt: '2026-12-03T10:00:00.000Z',
              canDecide: false,
              warehouse: { name: 'Utama' },
              progress: { counted: 2, total: 2 },
            },
          ],
          totalPages: 1,
        },
      },
    });

    const items = await fetchOpnameActionItems(true);

    expect(items).toEqual([
      {
        id: 'o1',
        number: 'SO/2026/12/0001',
        date: '2026-12-01',
        submittedAt: '2026-12-03T10:00:00.000Z',
        warehouseName: 'Utama',
        counted: 2,
        total: 2,
        createdByName: '',
      },
    ]);
  });

  it('lists low stock for active warehouses and counts products, not warehouse rows', async () => {
    get
      .mockResolvedValueOnce({
        data: {
          data: {
            results: [
              { id: 'w1', code: 'GDG-001', name: 'Utama', isActive: true },
              { id: 'w2', code: 'GDG-002', name: 'Cadangan', isActive: true },
            ],
            totalPages: 1,
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          data: {
            items: [
              { productId: 'p1', name: 'Kertas', quantity: 0, minQty: 5 },
              { productId: 'p2', name: 'Tinta', quantity: 5, minQty: 5 },
            ],
          },
        },
      })
      .mockResolvedValueOnce({ data: { data: { items: [] } } });

    const items = await fetchWarehouseStockActionItems();

    expect(items).toEqual([
      {
        key: 'w1:p1',
        warehouseId: 'w1',
        warehouseCode: 'GDG-001',
        warehouseName: 'Utama',
        productId: 'p1',
        productName: 'Kertas',
        sku: '',
        unit: '',
        quantity: 0,
        minQty: 5,
      },
    ]);
    expect(get).toHaveBeenCalledWith('/v1/warehouses', {
      params: { status: 'active', page: 1, limit: 100 },
      ...noStoreRequest,
    });
  });
});
