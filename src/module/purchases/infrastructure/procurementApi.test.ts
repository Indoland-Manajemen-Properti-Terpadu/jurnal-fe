import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  approveProcurement,
  createOrdersFromProcurement,
  rejectProcurement,
  saveProcurement,
  submitProcurement,
} from '@/module/purchases/infrastructure/procurementApi';
import type { ProcurementInput } from '@/module/purchases/domain/procurement';

const { put, post } = vi.hoisted(() => ({ put: vi.fn(), post: vi.fn() }));

vi.mock('@/module/purchases/infrastructure/purchaseHttp', () => ({
  http: { put: (...args: unknown[]) => put(...args), post: (...args: unknown[]) => post(...args) },
}));

vi.mock('@/module/purchases/infrastructure/requestMappers', () => ({
  toPurchaseRequest: (dto: unknown) => ({ mapped: dto }),
}));

describe('procurement API', () => {
  beforeEach(() => {
    put.mockReset();
    post.mockReset();
    put.mockResolvedValue({ data: { id: 'request-1' } });
    post.mockResolvedValue({ data: { id: 'request-1' } });
  });

  it('updates the procurement document', async () => {
    const input: ProcurementInput = {
      route: 'BIDDING',
      singleReason: '',
      belowMinQuotesReason: '',
      reason: '',
      negotiationNote: '',
      quotes: [],
    };
    await saveProcurement('request-1', input);

    expect(put).toHaveBeenCalledWith('/v1/purchase-requests/request-1/procurement', input);
  });

  it('sends the revision note only for a resubmission', async () => {
    await submitProcurement('request-1', 'Harga dan termin diperbarui');
    expect(post).toHaveBeenLastCalledWith('/v1/purchase-requests/request-1/procurement/submit', {
      revisionNote: 'Harga dan termin diperbarui',
    });

    await submitProcurement('request-1');
    expect(post).toHaveBeenLastCalledWith(
      '/v1/purchase-requests/request-1/procurement/submit',
      undefined
    );
  });

  it('sends the rejection kind and reason', async () => {
    await rejectProcurement('request-1', 'Perlu revisi harga', 'REVISION');
    expect(post).toHaveBeenLastCalledWith('/v1/purchase-requests/request-1/procurement/reject', {
      reason: 'Perlu revisi harga',
      rejectKind: 'REVISION',
    });
  });

  it('keeps approval notes optional and creates the order from the procurement action', async () => {
    await approveProcurement('request-1', 'Disetujui');
    expect(post).toHaveBeenLastCalledWith('/v1/purchase-requests/request-1/procurement/approve', {
      note: 'Disetujui',
    });

    await createOrdersFromProcurement('request-1');
    expect(post).toHaveBeenLastCalledWith('/v1/purchase-requests/request-1/procurement/orders');
  });
});
