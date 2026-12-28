import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from '@/lib/http/apiClient';
import { deleteSalePayment, fetchSalePaymentSummary } from './saleApi';

vi.mock('@/lib/http/apiClient', () => ({ default: { get: vi.fn(), delete: vi.fn() } }));

describe('fetchSalePaymentSummary', () => {
  beforeEach(() => {
    vi.mocked(apiClient.get).mockReset();
  });

  it('maps the three figures', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({
      data: {
        data: {
          thisMonth: { amount: 520000, count: 4, monthStart: '2026-10-31T17:00:00.000Z' },
          total: { amount: 62025000, count: 242 },
          withholding: 0,
          precision: 2,
        },
      },
    });
    expect(
      await fetchSalePaymentSummary({ startDate: '2026-12-01', endDate: '2026-12-31' })
    ).toEqual({
      thisMonth: { amount: 520000, count: 4 },
      total: { amount: 62025000, count: 242 },
      withholding: 0,
    });
    expect(apiClient.get).toHaveBeenCalledWith('/v1/sale-payments/summary', {
      params: { startDate: '2026-12-01', endDate: '2026-12-31' },
    });
  });

  it('falls back to zeros when the answer is empty', async () => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { data: {} } });
    expect(await fetchSalePaymentSummary()).toEqual({
      thisMonth: { amount: 0, count: 0 },
      total: { amount: 0, count: 0 },
      withholding: 0,
    });
  });
});

describe('deleteSalePayment', () => {
  beforeEach(() => {
    vi.mocked(apiClient.delete).mockReset();
  });

  it('sends the required cancellation reason to the backend', async () => {
    vi.mocked(apiClient.delete).mockResolvedValue({ data: {} });
    await deleteSalePayment('payment-1', 'Pembayaran keliru');
    expect(apiClient.delete).toHaveBeenCalledWith('/v1/sale-payments/payment-1', {
      data: { reason: 'Pembayaran keliru' },
    });
  });
});
