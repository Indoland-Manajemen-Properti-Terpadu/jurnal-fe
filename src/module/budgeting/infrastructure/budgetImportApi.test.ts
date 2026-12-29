import { vi } from 'vitest';
import apiClient from '@/lib/http/apiClient';
import {
  applyBudgetImport,
  budgetImportError,
  downloadBudgetImportTemplate,
  previewBudgetImport,
} from './budgetImportApi';

vi.mock('@/lib/http/apiClient', () => ({ default: { post: vi.fn() } }));

describe('budget import API contract', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('sends every unsaved editor line and the revision for the template', async () => {
    const blob = new Blob(['xlsx']);
    vi.mocked(apiClient.post).mockResolvedValueOnce({ data: blob });
    const lines = [{ account: 'a', month: 1, amount: 10 }];
    expect(await downloadBudgetImportTemplate(2026, 4, lines)).toBe(blob);
    expect(apiClient.post).toHaveBeenCalledWith(
      '/v1/budgets/2026/import/template',
      { revision: 4, lines },
      { responseType: 'blob' }
    );
  });

  it('previews and applies the same file with revision and token', async () => {
    const file = new File(['Akun,Januari\n4-1,100'], 'anggaran.csv', { type: 'text/csv' });
    const preview = { canApply: true, previewToken: 'token' };
    const applied = { replaceAll: false, lines: [{ account: 'a', month: 1, amount: 100 }] };
    vi.mocked(apiClient.post)
      .mockResolvedValueOnce({ data: { data: preview } })
      .mockResolvedValueOnce({ data: { data: applied } });
    expect(await previewBudgetImport(2026, 0, file)).toBe(preview);
    expect(await applyBudgetImport(2026, 0, file, 'token')).toBe(applied);
    const [previewPath, previewBody] = vi.mocked(apiClient.post).mock.calls[0];
    const [applyPath, applyBody] = vi.mocked(apiClient.post).mock.calls[1];
    expect(previewPath).toBe('/v1/budgets/2026/import');
    expect(applyPath).toBe('/v1/budgets/2026/import/apply');
    expect((previewBody as FormData).get('file')).toBe(file);
    expect((previewBody as FormData).get('revision')).toBe('0');
    expect((applyBody as FormData).get('file')).toBe(file);
    expect((applyBody as FormData).get('revision')).toBe('0');
    expect((applyBody as FormData).get('previewToken')).toBe('token');
  });

  it('shows backend messages from JSON and blob errors', async () => {
    expect(
      await budgetImportError(
        {
          isAxiosError: true,
          response: { data: { message: 'Hanya pengaju yang dapat mengubah anggaran.' } },
        },
        'fallback'
      )
    ).toBe('Hanya pengaju yang dapat mengubah anggaran.');
    const blob = new Blob(
      [JSON.stringify({ message: 'Anggaran sudah direvisi. Muat ulang halaman.' })],
      { type: 'application/json' }
    );
    expect(
      await budgetImportError({ isAxiosError: true, response: { data: blob } }, 'fallback')
    ).toBe('Anggaran sudah direvisi. Muat ulang halaman.');
  });
});
