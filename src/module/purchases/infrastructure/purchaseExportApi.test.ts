import { beforeEach, describe, expect, it, vi } from 'vitest';
import { exportPurchaseDetail, exportPurchaseList } from './purchaseExportApi';

const { blob } = vi.hoisted(() => ({ blob: vi.fn() }));
vi.mock('@/module/purchases/infrastructure/purchaseHttp', () => ({ http: { blob } }));

describe('purchase exports', () => {
  beforeEach(() => blob.mockReset());

  it('sends list filters without pagination', () => {
    exportPurchaseList('paymentRequests', 'pdf', {
      page: 3,
      limit: 10,
      search: 'vendor',
      status: 'APPROVED',
      kind: 'DP',
    });
    expect(blob).toHaveBeenCalledWith('/v1/purchase-payment-requests/export', {
      search: 'vendor',
      status: 'APPROVED',
      kind: 'DP',
      format: 'pdf',
    });
  });

  it('targets the procurement detail for a request', () => {
    exportPurchaseDetail('procurement', 'pr-1', 'xlsx');
    expect(blob).toHaveBeenCalledWith('/v1/purchase-requests/pr-1/procurement/export', {
      format: 'xlsx',
    });
  });
});
