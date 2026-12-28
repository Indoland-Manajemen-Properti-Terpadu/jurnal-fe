import apiClient from '@/lib/http/apiClient';
import type { MasterImportPreview, MasterImportResult } from '@/lib/http/masterImport';
import { downloadBlob } from '../presentation/hooks/downloadBlob';

type Envelope<T> = { code: number; message: string; data: T };

export const SALE_IMPORT_ENDPOINTS = {
  template: '/v1/sales/import/template',
  preview: '/v1/sales/import',
  commit: '/v1/sales/commit/import',
} as const;

export const downloadSaleImportTemplate = async (): Promise<void> => {
  const response = await apiClient.get<Blob>(SALE_IMPORT_ENDPOINTS.template, {
    responseType: 'blob',
  });
  downloadBlob(response.data, 'template-impor-faktur-penjualan.xlsx');
};

export const previewSaleImport = async (file: File): Promise<MasterImportPreview> => {
  const form = new FormData();
  form.append('file', file);
  const { data } = await apiClient.post<Envelope<MasterImportPreview>>(
    SALE_IMPORT_ENDPOINTS.preview,
    form
  );
  return data.data;
};

export const commitSaleImport = async (
  file: File,
  previewToken: string
): Promise<MasterImportResult> => {
  const form = new FormData();
  form.append('file', file);
  form.append('previewToken', previewToken);
  const { data } = await apiClient.post<Envelope<MasterImportResult>>(
    SALE_IMPORT_ENDPOINTS.commit,
    form
  );
  return data.data;
};
