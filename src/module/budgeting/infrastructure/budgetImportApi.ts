import axios from 'axios';
import apiClient from '@/lib/http/apiClient';
import type { BudgetLine } from '../domain/budget';
import type { BudgetImportApplied, BudgetImportPreview } from '../domain/budgetImport';

type Envelope<T> = { data: T };
const path = (year: number) => `/v1/budgets/${year}/import`;

const blobText = (blob: Blob): Promise<string> =>
  typeof blob.text === 'function'
    ? blob.text()
    : new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ''));
        reader.onerror = () => reject(reader.error);
        reader.readAsText(blob);
      });

export async function downloadBudgetImportTemplate(
  year: number,
  revision: number,
  lines: BudgetLine[]
): Promise<Blob> {
  const response = await apiClient.post<Blob>(
    `${path(year)}/template`,
    { revision, lines },
    {
      responseType: 'blob',
    }
  );
  return response.data;
}

const formData = (file: File, revision: number, previewToken?: string) => {
  const form = new FormData();
  form.append('file', file);
  form.append('revision', String(revision));
  if (previewToken) form.append('previewToken', previewToken);
  return form;
};

export async function previewBudgetImport(year: number, revision: number, file: File) {
  const response = await apiClient.post<Envelope<BudgetImportPreview>>(
    path(year),
    formData(file, revision)
  );
  return response.data.data;
}

export async function applyBudgetImport(
  year: number,
  revision: number,
  file: File,
  previewToken: string
) {
  const response = await apiClient.post<Envelope<BudgetImportApplied>>(
    `${path(year)}/apply`,
    formData(file, revision, previewToken)
  );
  return response.data.data;
}

export async function budgetImportError(error: unknown, fallback: string): Promise<string> {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    const data = error.response?.data;
    if (data instanceof Blob) {
      try {
        const decoded: unknown = JSON.parse(await blobText(data));
        if (
          decoded &&
          typeof decoded === 'object' &&
          'message' in decoded &&
          typeof decoded.message === 'string'
        ) {
          return decoded.message;
        }
      } catch {
        return fallback;
      }
    }
    return data?.message || fallback;
  }
  return fallback;
}
