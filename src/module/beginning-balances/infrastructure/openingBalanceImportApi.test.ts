import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from '@/lib/http/apiClient';
import { API_ACCOUNT } from '@/lib/http/endpoints';
import {
  applyOpeningBalanceImport,
  downloadOpeningBalanceTemplate,
  previewOpeningBalanceImport,
} from './openingBalanceImportApi';

vi.mock('@/lib/http/apiClient', () => ({ default: { post: vi.fn() } }));

describe('opening balance import API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('downloads a snapshot of current editor amounts through POST', async () => {
    const blob = new Blob(['xlsx']);
    vi.mocked(apiClient.post).mockResolvedValue({ data: blob });
    expect(await downloadOpeningBalanceTemplate([{ account: 'a', debit: 12 }])).toBe(blob);
    expect(apiClient.post).toHaveBeenCalledWith(
      API_ACCOUNT.OPENING_BALANCE_IMPORT_TEMPLATE,
      {
        balances: [{ account: 'a', debit: 12 }],
      },
      { responseType: 'blob' }
    );
  });

  it('previews and applies the same original file with its token', async () => {
    const file = new File(['data'], 'balances.csv', { type: 'text/csv' });
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      data: { data: { rows: [], canApply: true } },
    });
    vi.mocked(apiClient.post).mockResolvedValueOnce({
      data: { data: { replaceAll: true, applied: 1, balances: [] } },
    });
    await previewOpeningBalanceImport(file);
    await applyOpeningBalanceImport(file, 'signed');
    const previewBody = vi.mocked(apiClient.post).mock.calls[0][1] as FormData;
    const applyBody = vi.mocked(apiClient.post).mock.calls[1][1] as FormData;
    expect(previewBody.get('file')).toBe(file);
    expect(applyBody.get('file')).toBe(file);
    expect(applyBody.get('previewToken')).toBe('signed');
    expect(vi.mocked(apiClient.post).mock.calls[1][0]).toBe(
      API_ACCOUNT.OPENING_BALANCE_IMPORT_APPLY
    );
  });
});
