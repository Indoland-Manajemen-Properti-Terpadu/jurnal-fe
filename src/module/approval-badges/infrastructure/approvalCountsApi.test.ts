import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from '@/lib/http/apiClient';
import {
  fetchBudgetApprovalCount,
  fetchExpenseApprovalCount,
  fetchOpnameApprovalCount,
  fetchPettyCashApprovalCount,
  fetchPurchasePriceChangeApprovalCount,
  fetchPurchaseOperationalCounts,
  fetchSalesActionCounts,
  fetchTransferApprovalCount,
} from './approvalCountsApi';

vi.mock('@/lib/http/apiClient', () => ({ default: { get: vi.fn() } }));

const get = vi.mocked(apiClient.get);
const noStoreRequest = {
  adapter: 'fetch',
  fetchOptions: { cache: 'no-store' },
};

describe('approval counts', () => {
  beforeEach(() => {
    get.mockReset();
  });

  it('checks expense details because the list has no per-user approval flag', async () => {
    get
      .mockResolvedValueOnce({
        data: { data: { results: [{ id: 'e1' }, { id: 'e2' }], totalPages: 1 } },
      })
      .mockResolvedValueOnce({ data: { data: { canDecide: true } } })
      .mockResolvedValueOnce({ data: { data: { canDecide: false } } });
    expect(await fetchExpenseApprovalCount()).toBe(1);
    expect(get).toHaveBeenNthCalledWith(1, '/v1/purchase-bills/expenses', {
      params: { status: 'PENDING_APPROVAL', page: 1, limit: 100 },
      ...noStoreRequest,
    });
    expect(get).toHaveBeenNthCalledWith(2, '/v1/purchase-bills/expenses/e1', noStoreRequest);
    expect(get).toHaveBeenNthCalledWith(3, '/v1/purchase-bills/expenses/e2', noStoreRequest);
  });

  it('counts all Superadmin expense queues including unpaid bills', async () => {
    get.mockResolvedValueOnce({
      data: {
        data: {
          summary: {
            pendingVerification: { count: 2 },
            pendingApproval: { count: 3 },
            unpaid: { count: 5 },
          },
        },
      },
    });
    expect(await fetchExpenseApprovalCount(true)).toBe(10);
    expect(get).toHaveBeenCalledWith('/v1/purchase-bills/expenses', {
      params: { page: 1, limit: 1 },
      ...noStoreRequest,
    });
  });

  it('uses payable statuses when an expense summary is unavailable', async () => {
    get
      .mockResolvedValueOnce({ data: { data: { results: [] } } })
      .mockResolvedValueOnce({ data: { data: { totalResults: 1 } } })
      .mockResolvedValueOnce({ data: { data: { totalResults: 4 } } })
      .mockResolvedValueOnce({ data: { data: { totalResults: 2 } } });

    expect(await fetchExpenseApprovalCount(true)).toBe(7);
    expect(get).toHaveBeenNthCalledWith(2, '/v1/purchase-bills/expenses', {
      params: { status: 'PENDING_APPROVAL', page: 1, limit: 1 },
      ...noStoreRequest,
    });
    expect(get).toHaveBeenNthCalledWith(3, '/v1/purchase-bills/expenses', {
      params: { status: 'UNPAID', page: 1, limit: 1 },
      ...noStoreRequest,
    });
    expect(get).toHaveBeenNthCalledWith(4, '/v1/purchase-bills/expenses', {
      params: { status: 'PARTIAL', page: 1, limit: 1 },
      ...noStoreRequest,
    });
  });

  it('does not count transfers that await another approver', async () => {
    get.mockResolvedValue({
      data: { data: { results: [{ canDecide: false }, { canDecide: true }], totalPages: 1 } },
    });
    expect(await fetchTransferApprovalCount()).toBe(1);
    expect(await fetchTransferApprovalCount(true)).toBe(2);
  });

  it('counts only price changes this user can decide', async () => {
    get.mockResolvedValue({
      data: {
        data: {
          results: [
            { status: 'PENDING_APPROVAL', canDecide: true },
            { status: 'PENDING_APPROVAL', canDecide: false },
          ],
          totalPages: 1,
        },
      },
    });

    expect(await fetchPurchasePriceChangeApprovalCount()).toBe(1);
    expect(get).toHaveBeenCalledWith('/v1/purchase-orders/price-changes', {
      params: { status: 'PENDING_APPROVAL', page: 1, limit: 100 },
      ...noStoreRequest,
    });
  });

  it('counts only opnames this user can decide across pages', async () => {
    get
      .mockResolvedValueOnce({
        data: { data: { results: [{ canDecide: false }, { canDecide: true }], totalPages: 2 } },
      })
      .mockResolvedValueOnce({ data: { data: { results: [{ canDecide: true }], totalPages: 2 } } });
    expect(await fetchOpnameApprovalCount()).toBe(2);
    expect(get).toHaveBeenNthCalledWith(1, '/v1/stock/opnames', {
      params: { status: 'pending_approval', page: 1, limit: 100 },
      ...noStoreRequest,
    });
    expect(get).toHaveBeenNthCalledWith(2, '/v1/stock/opnames', {
      params: { status: 'pending_approval', page: 2, limit: 100 },
      ...noStoreRequest,
    });
  });

  it('checks each pending budget detail for the current user', async () => {
    get
      .mockResolvedValueOnce({
        data: {
          data: [
            { year: 2025, status: 'APPROVED' },
            { year: 2026, status: 'PENDING_APPROVAL' },
          ],
        },
      })
      .mockResolvedValueOnce({ data: { data: { canDecide: true } } });
    expect(await fetchBudgetApprovalCount()).toBe(1);
    expect(get).toHaveBeenCalledTimes(2);
    expect(get).toHaveBeenNthCalledWith(1, '/v1/budgets', noStoreRequest);
    expect(get).toHaveBeenNthCalledWith(2, '/v1/budgets/2026', noStoreRequest);
  });

  it('adds only the current user’s pending petty cash decisions across approval queues', async () => {
    get
      .mockResolvedValueOnce({
        data: { data: { results: [{ canDecide: true }, { canDecide: false }], totalPages: 1 } },
      })
      .mockResolvedValueOnce({ data: { data: { results: [{ canDecide: false }], totalPages: 1 } } })
      .mockResolvedValueOnce({ data: { data: { results: [{ canDecide: true }], totalPages: 1 } } })
      .mockResolvedValueOnce({ data: { data: { results: [{ canDecide: true }], totalPages: 1 } } });

    expect(await fetchPettyCashApprovalCount()).toBe(3);
    expect(get).toHaveBeenNthCalledWith(1, '/v1/petty-cash/counts', {
      params: { status: 'SUBMITTED', page: 1, limit: 100 },
      ...noStoreRequest,
    });
    expect(get).toHaveBeenNthCalledWith(2, '/v1/petty-cash/reimbursements', {
      params: { status: 'SUBMITTED', page: 1, limit: 100 },
      ...noStoreRequest,
    });
    expect(get).toHaveBeenNthCalledWith(3, '/v1/petty-cash/vouchers', {
      params: { status: 'PENDING_APPROVAL', page: 1, limit: 100 },
      ...noStoreRequest,
    });
    expect(get).toHaveBeenNthCalledWith(4, '/v1/petty-cash/advances', {
      params: { status: 'PENDING_APPROVAL', page: 1, limit: 100 },
      ...noStoreRequest,
    });
  });

  it('counts Superadmin sales follow-ups by invoice, quote, order, and return', async () => {
    get
      .mockResolvedValueOnce({ data: { data: { pagination: { total: 8 } } } })
      .mockResolvedValueOnce({
        data: { data: { summary: { ready: { count: 2 }, partial: { count: 1 } } } },
      })
      .mockResolvedValueOnce({
        data: { data: { summary: { waiting: { count: 3 }, credit: { count: 1 } } } },
      })
      .mockResolvedValueOnce({
        data: {
          data: {
            results: [
              { status: 'ACCEPTED', order: null },
              { status: 'ACCEPTED', order: 'o1' },
            ],
            totalPages: 1,
          },
        },
      });

    expect(await fetchSalesActionCounts()).toEqual({
      invoices: 8,
      quotes: 1,
      orders: 3,
      returns: 4,
    });
    expect(get).toHaveBeenNthCalledWith(1, '/v1/sales', {
      params: { paymentStatus: 'UNPAID,OVERDUE', page: 1, limit: 1 },
      ...noStoreRequest,
    });
  });

  it('counts unpaid bills and payment requests awaiting a voucher or payment', async () => {
    get
      .mockResolvedValueOnce({ data: { data: { summary: { unpaid: 5 } } } })
      .mockResolvedValueOnce({
        data: { data: { summary: { waitingVoucher: 2, waitingPayment: 3 } } },
      });
    expect(await fetchPurchaseOperationalCounts()).toEqual({ bills: 5, payments: 5 });
  });
});
