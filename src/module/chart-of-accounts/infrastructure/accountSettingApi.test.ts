import { beforeEach, describe, expect, it, vi } from 'vitest';
import { API_ACCOUNT } from '@/lib/http/endpoints';
import {
  commitAccountImport,
  downloadAccountExport,
  downloadAccountImportTemplate,
  getAccountResetStatus,
  resetAccountsToDefault,
  uploadAccountImportFile,
} from './accountSettingApi';

const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));

vi.mock('@/lib/http/apiClient', () => ({
  default: { get: http.get, post: http.post },
}));

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

describe('accountSettingApi', () => {
  let anchors: HTMLAnchorElement[];

  beforeEach(() => {
    vi.clearAllMocks();
    anchors = [];
    window.URL.createObjectURL = vi.fn(() => 'blob:mock');
    window.URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function click(
      this: HTMLAnchorElement
    ) {
      anchors.push(this);
    });
  });

  describe('file download (characterization)', () => {
    it('uses the server template filename', async () => {
      http.get.mockResolvedValue({
        status: 200,
        data: new Blob(['x']),
        headers: { 'content-disposition': 'attachment; filename="account-import-template.xlsx"' },
      });

      await downloadAccountImportTemplate();

      expect(http.get).toHaveBeenCalledWith(API_ACCOUNT.GET_IMPORT_TEMPLATE_ACCOUNT, {
        responseType: 'blob',
      });
      expect(anchors).toHaveLength(1);
      expect(anchors[0].download).toBe('account-import-template.xlsx');
      expect(window.URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock');
    });

    it('saves the export as Bagan_Akun_<date>.xlsx and keeps the server content type', async () => {
      http.get.mockResolvedValue({
        status: 200,
        data: new Blob(['x']),
        headers: { 'content-type': XLSX },
      });

      await downloadAccountExport();

      expect(http.get).toHaveBeenCalledWith(API_ACCOUNT.GET_EXPORT_ACCOUNT, {
        responseType: 'blob',
      });
      expect(anchors[0].download).toMatch(/^Bagan_Akun_\d{4}-\d{2}-\d{2}\.xlsx$/);
    });

    it('does not save an error response body as a spreadsheet (R7)', async () => {
      http.get.mockResolvedValue({
        status: 500,
        data: new Blob(['{"message":"server error"}']),
        headers: { 'content-type': 'application/json' },
      });

      await expect(downloadAccountExport()).rejects.toThrow();
      await expect(downloadAccountImportTemplate()).rejects.toThrow();
      expect(anchors).toHaveLength(0);
    });

    it('lets a request error reach the caller and saves nothing (R7)', async () => {
      const error = new Error('Request failed with status code 500');
      http.get.mockRejectedValue(error);

      await expect(downloadAccountExport()).rejects.toBe(error);
      await expect(downloadAccountImportTemplate()).rejects.toBe(error);
      expect(anchors).toHaveLength(0);
    });

    it('throws when there is no body', async () => {
      http.get.mockResolvedValue(null);
      await expect(downloadAccountExport()).rejects.toThrow('Gagal mengekspor data bagan akun.');
      await expect(downloadAccountImportTemplate()).rejects.toThrow(
        'Gagal mengunduh template impor akun.'
      );
      expect(anchors).toHaveLength(0);
    });
  });

  describe('import, commit and reset (characterization)', () => {
    it('checks server reset eligibility for this site', async () => {
      const status = { canReset: false, reason: 'Site has journals' };
      http.get.mockResolvedValueOnce({ data: { data: status } });
      await expect(getAccountResetStatus()).resolves.toEqual(status);
      expect(http.get).toHaveBeenCalledWith(API_ACCOUNT.GET_RESET_ACCOUNT_STATUS);
    });

    it('rejects a reset precheck without a trustworthy eligibility flag', async () => {
      http.get.mockResolvedValueOnce({ data: { data: { reason: 'Unknown' } } });
      await expect(getAccountResetStatus()).rejects.toThrow();
    });

    it('posts the file as multipart form data and normalizes an array response', async () => {
      http.post.mockResolvedValue({
        data: {
          data: [
            { totalData: [{ accountNumber: '1', name: 'a' }] },
            { correctData: [{ accountNumber: '1', name: 'a' }] },
            { wrongData: [] },
            { wrongMessages: [['x']] },
            {
              summary: {
                totalRows: 1,
                validRows: 1,
                invalidRows: 0,
                canImport: true,
                previewToken: 'signed',
              },
            },
          ],
        },
      });

      const file = new File(['x'], 'akun.xlsx');
      const result = await uploadAccountImportFile(file);

      const [url, body] = http.post.mock.calls[0];
      expect(url).toBe(API_ACCOUNT.POST_IMPORT_ACCOUNT);
      expect((body as FormData).get('attachments')).toBe(file);
      expect(http.post.mock.calls[0]).toHaveLength(2);
      expect(result.correctData).toHaveLength(1);
      expect(result.wrongMessages).toEqual([['x']]);
      expect(result.summary.previewToken).toBe('signed');
    });

    it('normalizes an object response and fills missing lists with empty arrays', async () => {
      http.post.mockResolvedValue({ data: { data: { correctData: [{ accountNumber: '2' }] } } });
      const result = await uploadAccountImportFile(new File(['x'], 'a.csv'));
      expect(result).toEqual({
        totalData: [],
        correctData: [{ accountNumber: '2' }],
        wrongData: [],
        wrongMessages: [],
        summary: {
          totalRows: 0,
          validRows: 0,
          invalidRows: 0,
          canImport: false,
          previewToken: null,
        },
      });
    });

    it('lets upload, commit and reset errors reach the caller', async () => {
      const error = new Error('boom');
      http.post.mockRejectedValue(error);
      await expect(uploadAccountImportFile(new File(['x'], 'a.xlsx'))).rejects.toBe(error);
      await expect(
        commitAccountImport({ file: new File(['x'], 'a.xlsx'), previewToken: 'signed' })
      ).rejects.toBe(error);
      await expect(resetAccountsToDefault()).rejects.toBe(error);
    });

    it('commits and resets through their endpoints and returns the body', async () => {
      http.post.mockResolvedValue({ data: { data: { imported: 1, importedLines: 1, failed: 0 } } });
      const file = new File(['x'], 'a.xlsx');
      const payload = { file, previewToken: 'signed' };

      await expect(commitAccountImport(payload)).resolves.toEqual({
        imported: 1,
        importedLines: 1,
        failed: 0,
      });
      const [url, body] = http.post.mock.calls[0];
      expect(url).toBe(API_ACCOUNT.POST_COMMIT_IMPORT_ACCOUNT);
      expect((body as FormData).get('attachments')).toBe(file);
      expect((body as FormData).get('previewToken')).toBe('signed');
      await expect(resetAccountsToDefault()).resolves.toEqual({
        data: { imported: 1, importedLines: 1, failed: 0 },
      });
      expect(http.post).toHaveBeenCalledWith(API_ACCOUNT.POST_RESET_ACCOUNT);
    });
  });
});
