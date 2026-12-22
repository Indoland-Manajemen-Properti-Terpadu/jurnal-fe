import { describe, expect, it, vi } from 'vitest';
import apiClient from '@/lib/http/apiClient';
import { fetchSaleListExport } from './saleListExportApi';

vi.mock('@/lib/http/apiClient', () => ({ default: { get: vi.fn() } }));

describe('sale list export API', () => {
  it('sends the selected filters without a page limit and asks for a blob', async () => {
    const blob = new Blob(['report']);
    vi.mocked(apiClient.get).mockResolvedValue({ data: blob });
    const params = { tab: 'running', search: 'AAB', sortOrder: 'asc' };
    expect(await fetchSaleListExport('quotes', 'xlsx', params)).toBe(blob);
    expect(apiClient.get).toHaveBeenCalledWith('/v1/sale-quotes/export/xlsx', {
      params,
      responseType: 'blob',
    });
  });
});
