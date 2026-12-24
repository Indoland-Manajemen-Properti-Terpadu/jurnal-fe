import { beforeEach, describe, expect, it, vi } from 'vitest';
import { commitSettingsImport, previewSettingsImport } from './settingsImportApi';

const http = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock('@/lib/http/apiClient', () => ({ default: http }));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('settings import contract', () => {
  const bases = {
    paymentTerms: '/v1/settings/payment-terms',
    paymentMethods: '/v1/payment-methods',
    taxes: '/v1/taxes',
    numberFormats: '/v1/settings/number-formats',
  } as const;

  for (const [kind, base] of Object.entries(bases) as Array<[keyof typeof bases, string]>) {
    it(`${kind} previews without a token and commits the same file with a token`, async () => {
      const file = new File(['Nama'], 'data.csv', { type: 'text/csv' });
      http.post.mockResolvedValueOnce({
        data: { data: { canImport: true, previewToken: 'token' } },
      });
      http.post.mockResolvedValueOnce({
        data: { data: { imported: 1, importedLines: 1, failed: 0 } },
      });

      expect((await previewSettingsImport(kind, file)).previewToken).toBe('token');
      const previewCall = http.post.mock.calls[0];
      expect(previewCall[0]).toBe(`${base}/import`);
      expect(previewCall[1].get('file')).toBe(file);
      expect(previewCall[1].has('previewToken')).toBe(false);

      expect(await commitSettingsImport(kind, file, 'token')).toMatchObject({ imported: 1 });
      const commitCall = http.post.mock.calls[1];
      expect(commitCall[0]).toBe(`${base}/commit/import`);
      expect(commitCall[1].get('file')).toBe(file);
      expect(commitCall[1].get('previewToken')).toBe('token');
    });
  }
});
