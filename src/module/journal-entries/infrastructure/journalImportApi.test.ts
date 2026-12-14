import { beforeEach, describe, expect, it, vi } from 'vitest';
import { API_ACCOUNT } from '@/lib/http/endpoints';
import {
  commitJournalImport,
  downloadJournalImportTemplate,
  previewJournalImport,
} from './journalImportApi';

const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/lib/http/apiClient', () => ({ default: http }));

describe('journal import API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('previews and commits the same original file with a token, without setting multipart headers', async () => {
    const file = new File(['original'], 'journals.xlsx');
    const preview = { rows: [], canImport: true, previewToken: 'signed' };
    http.post.mockResolvedValueOnce({ data: { code: 200, data: preview } });
    http.post.mockResolvedValueOnce({
      data: { code: 200, data: { imported: 1, importedLines: 2, journals: [] } },
    });

    await expect(previewJournalImport(file)).resolves.toBe(preview);
    await expect(commitJournalImport(file, 'signed')).resolves.toMatchObject({ imported: 1 });

    const [previewUrl, previewForm] = http.post.mock.calls[0];
    const [commitUrl, commitForm] = http.post.mock.calls[1];
    expect(previewUrl).toBe(API_ACCOUNT.POST_JOURNAL_IMPORT_PREVIEW);
    expect(commitUrl).toBe(API_ACCOUNT.POST_JOURNAL_IMPORT);
    expect(previewForm.get('attachments')).toBe(file);
    expect(commitForm.get('attachments')).toBe(file);
    expect(commitForm.get('previewToken')).toBe('signed');
    expect(http.post.mock.calls[0]).toHaveLength(2);
    expect(http.post.mock.calls[1]).toHaveLength(2);
  });

  it('downloads the server-named workbook', async () => {
    const clicked = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    window.URL.createObjectURL = vi.fn(() => 'blob:template');
    window.URL.revokeObjectURL = vi.fn();
    http.get.mockResolvedValue({
      status: 200,
      data: new Blob(['xlsx']),
      headers: { 'content-disposition': 'attachment; filename="journals-template.xlsx"' },
    });
    await downloadJournalImportTemplate();
    expect(http.get).toHaveBeenCalledWith(API_ACCOUNT.GET_JOURNAL_IMPORT_TEMPLATE, {
      responseType: 'blob',
    });
    expect(clicked).toHaveBeenCalledOnce();
    expect(window.URL.revokeObjectURL).toHaveBeenCalledWith('blob:template');
    clicked.mockRestore();
  });
});
