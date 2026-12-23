import apiClient from '@/lib/http/apiClient';
import { toApiError } from '@/lib/http/apiError';
import type { ExpenseListParams } from '@/module/costs/domain/expense';

export type ExpenseExportFormat = 'pdf' | 'xlsx' | 'csv';

const EXPENSES = '/v1/purchase-bills/expenses';

const download = async (url: string, params: Record<string, unknown>): Promise<Blob> => {
  try {
    const response = await apiClient.get<Blob>(url, {
      params,
      responseType: 'blob',
      timeout: 120_000,
    });
    return response.data;
  } catch (error) {
    throw toApiError(error);
  }
};

export const exportExpenseList = (format: ExpenseExportFormat, filters: ExpenseListParams) => {
  const { page: _page, limit: _limit, ...selection } = filters;
  return download(`${EXPENSES}/export`, { ...selection, format });
};

export const exportExpenseDetail = (id: string, format: ExpenseExportFormat) =>
  download(`${EXPENSES}/${encodeURIComponent(id)}/export`, { format });
