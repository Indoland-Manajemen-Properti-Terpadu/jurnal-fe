import axios from 'axios';
import apiClient from '@/lib/http/apiClient';
import { API_ACCOUNT } from '@/lib/http/endpoints';
import type {
  JournalImportPreview,
  JournalImportResult,
  JournalImportErrorDetail,
} from '../domain/journalImport';

interface ApiEnvelope<T> {
  code: number;
  message: string;
  data: T;
}

export const downloadJournalImportTemplate = async (): Promise<void> => {
  const response = await apiClient.get<Blob>(API_ACCOUNT.GET_JOURNAL_IMPORT_TEMPLATE, {
    responseType: 'blob',
  });
  if (response.status >= 400 || !response.data) throw new Error('Template unavailable');
  const disposition = response.headers?.['content-disposition'] as string | undefined;
  const filename =
    disposition?.match(/filename\*?=(?:UTF-8''|"?)([^";]+)/i)?.[1] || 'journals-template.xlsx';
  const url = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

export const previewJournalImport = async (file: File): Promise<JournalImportPreview> => {
  const form = new FormData();
  form.append('attachments', file);
  const response = await apiClient.post<ApiEnvelope<JournalImportPreview>>(
    API_ACCOUNT.POST_JOURNAL_IMPORT_PREVIEW,
    form
  );
  return response.data.data;
};

export const commitJournalImport = async (
  file: File,
  previewToken: string
): Promise<JournalImportResult> => {
  const form = new FormData();
  form.append('attachments', file);
  form.append('previewToken', previewToken);
  const response = await apiClient.post<ApiEnvelope<JournalImportResult>>(
    API_ACCOUNT.POST_JOURNAL_IMPORT,
    form
  );
  return response.data.data;
};

export interface JournalImportFailure {
  message: string;
  details: JournalImportErrorDetail[];
  code?: string;
  status?: number;
  uncertain: boolean;
}

export const journalImportFailure = (error: unknown): JournalImportFailure => {
  if (!axios.isAxiosError(error)) {
    return { message: error instanceof Error ? error.message : '', details: [], uncertain: false };
  }
  const data = error.response?.data as
    | { message?: string; data?: { errorCode?: string; details?: JournalImportErrorDetail[] } }
    | undefined;
  return {
    message: data?.message || error.message,
    details: Array.isArray(data?.data?.details) ? data.data.details : [],
    code: data?.data?.errorCode,
    status: error.response?.status,
    uncertain: !error.response,
  };
};
