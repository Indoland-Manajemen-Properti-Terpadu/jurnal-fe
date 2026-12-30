import { AxiosError } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient from '@/lib/http/apiClient';
import { commitContactImport, exportContacts, previewContactImport } from './contactApi';

vi.mock('@/lib/http/apiClient', () => ({ default: { get: vi.fn(), post: vi.fn() } }));

const get = vi.mocked(apiClient.get);
const post = vi.mocked(apiClient.post);
const refused = (data: unknown, status = 400) =>
  new AxiosError('failed', String(status), undefined, undefined, {
    status,
    statusText: '',
    data,
    headers: {},
    config: {} as never,
  });
const file = new File(['x'], 'kontak.xlsx');

describe('contact import preview and commit', () => {
  beforeEach(() => {
    get.mockReset();
    get.mockResolvedValue({ data: new Blob() } as never);
    post.mockReset();
  });

  it('requests a preview without treating it as a completed import', async () => {
    const preview = {
      kind: 'contacts',
      precision: 'exact',
      totalRows: 1,
      validRows: 1,
      invalidRows: 0,
      canImport: true,
      columns: [],
      rows: [],
      previewToken: 'preview-token',
    };
    post.mockResolvedValue({ data: { data: preview } } as never);

    await expect(previewContactImport(file)).resolves.toEqual(preview);
    expect(get).toHaveBeenCalledWith('/v1/contacts/import/template', { responseType: 'blob' });
    expect(post).toHaveBeenCalledWith('/v1/contacts/import', expect.any(FormData));
  });

  it('leaves any other failure as it came', async () => {
    const plain = refused({ message: 'Import validation failed' });
    post.mockRejectedValue(plain);
    await expect(previewContactImport(file)).rejects.toBe(plain);
  });

  it('commits the same file with its preview token', async () => {
    post.mockResolvedValue({ data: { data: { imported: 3 } } } as never);
    await expect(commitContactImport(file, 'preview-token')).resolves.toEqual({ imported: 3 });
    expect(post).toHaveBeenCalledWith('/v1/contacts/commit/import', expect.any(FormData));
  });
});

describe('contact export (PRO-72)', () => {
  it('sends the search and filters that are on screen', async () => {
    get.mockReset();
    get.mockResolvedValue({ data: new Blob(), headers: {} } as never);
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();

    await exportContacts({ search: ' budi ', contactType: 'Supplier', archived: true });

    expect(get).toHaveBeenCalledWith('/v1/contacts/export', {
      responseType: 'blob',
      params: { search: 'budi', contactType: 'Supplier', archived: true },
    });
  });
});
