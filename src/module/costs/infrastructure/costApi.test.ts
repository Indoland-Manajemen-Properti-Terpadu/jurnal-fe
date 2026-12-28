import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ExpenseDraftInput } from '@/module/costs/domain/expense';
import { createExpenseDraft, createExpenseTag, listExpenseTags, listExpenses } from './costApi';

const http = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  defaults: { baseURL: '' },
}));

vi.mock('@/lib/http/apiClient', () => ({ default: http }));

const draft = (tags: string[]): ExpenseDraftInput => ({
  vendor: 'contact-1',
  transactionDate: '2026-12-09',
  vendorInvoiceNumber: '',
  payLater: true,
  dueDate: '2026-12-23',
  paidDirect: null,
  lines: [
    {
      category: 'Listrik',
      description: 'Tagihan',
      gross: 111,
      account: 'account-1',
      ppnTax: 'vat-11',
      pphTax: '',
    },
  ],
  taxInvoiceNumber: '',
  memo: 'Lantai 3',
  tags,
});

describe('cost tag API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads and creates tags through the expense-scoped endpoints', async () => {
    http.get.mockResolvedValue({ data: { data: [{ id: 'tag-1', name: 'Lantai 3' }] } });
    expect(await listExpenseTags()).toEqual([{ id: 'tag-1', name: 'Lantai 3', color: undefined }]);
    expect(http.get).toHaveBeenCalledWith('/v1/purchase-bills/expenses/tags', {
      params: { limit: 100 },
      adapter: 'fetch',
      fetchOptions: { cache: 'no-store' },
    });

    http.post.mockResolvedValue({ data: { data: { id: 'tag-2', name: 'Lobby' } } });
    expect(await createExpenseTag('Lobby')).toEqual({ id: 'tag-2', name: 'Lobby' });
    expect(http.post).toHaveBeenCalledWith('/v1/purchase-bills/expenses/tags', { name: 'Lobby' });
  });

  it('sends the tag filter and preserves tag ids in the saved draft', async () => {
    http.get.mockResolvedValue({
      data: {
        data: {
          items: [],
          page: 1,
          limit: 10,
          totalPages: 0,
          totalResults: 0,
          precision: 2,
          summary: {
            pendingVerification: { count: 0, amount: 0 },
            pendingApproval: { count: 0, amount: 0 },
            unpaid: { count: 0, amount: 0 },
            thisMonth: 0,
          },
        },
      },
    });
    await listExpenses({ page: 1, tag: 'tag-1' });
    expect(http.get).toHaveBeenCalledWith('/v1/purchase-bills/expenses', {
      params: { period: 'all', page: 1, tag: 'tag-1' },
    });

    http.post.mockResolvedValue({ data: { data: { id: 'expense-1', tags: ['tag-1'] } } });
    const result = await createExpenseDraft(draft(['tag-1']));
    expect(http.post).toHaveBeenCalledWith('/v1/purchase-bills/expenses', {
      ...draft(['tag-1']),
      lines: [{ ...draft(['tag-1']).lines[0], gross: 111 }],
      paidDirect: null,
    });
    expect(result.tags).toEqual(['tag-1']);
  });
});
