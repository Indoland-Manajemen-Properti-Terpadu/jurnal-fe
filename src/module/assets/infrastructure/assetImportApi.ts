import axios from 'axios';
import apiClient from '@/lib/http/apiClient';
import type {
  AssetImportFailure,
  AssetImportPreview,
  AssetImportResult,
} from '@/module/assets/domain/assetImport';

const ENDPOINTS = {
  template: '/v1/assets/import/template',
  preview: '/v1/assets/import/preview',
  commit: '/v1/assets/import',
} as const;

interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

export const downloadAssetImportTemplate = async (): Promise<void> => {
  const response = await apiClient.get<Blob>(ENDPOINTS.template, { responseType: 'blob' });
  if (!response.data || response.status >= 400) {
    throw new Error('Template impor aset tidak tersedia.');
  }
  const disposition = response.headers?.['content-disposition'] as string | undefined;
  const filename = disposition?.match(/filename\*?=(?:UTF-8''|"?)([^";]+)/i)?.[1];
  const url = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename || 'template-impor-aset-tetap.xlsx';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const previewAssetImport = async (file: File): Promise<AssetImportPreview> => {
  const form = new FormData();
  form.append('file', file);
  const response = await apiClient.post<ApiEnvelope<AssetImportPreview>>(ENDPOINTS.preview, form);
  return response.data.data;
};

export const commitAssetImport = async (
  file: File,
  previewToken: string
): Promise<AssetImportResult> => {
  const form = new FormData();
  form.append('file', file);
  form.append('previewToken', previewToken);
  const response = await apiClient.post<ApiEnvelope<AssetImportResult>>(ENDPOINTS.commit, form);
  return response.data.data;
};

export const assetImportFailure = (error: unknown): AssetImportFailure => {
  if (!axios.isAxiosError(error)) {
    return { message: error instanceof Error ? error.message : '', details: [], uncertain: false };
  }
  const data = error.response?.data as
    | {
        message?: string;
        data?: { errorCode?: string; details?: AssetImportFailure['details'] };
      }
    | undefined;
  return {
    message: data?.message || error.message,
    details: Array.isArray(data?.data?.details) ? data.data.details : [],
    status: error.response?.status,
    code: data?.data?.errorCode,
    uncertain: !error.response,
  };
};
