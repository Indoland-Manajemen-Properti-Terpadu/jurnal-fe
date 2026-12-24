import apiClient from '@/lib/http/apiClient';

export type SettingsImportKind = 'paymentTerms' | 'paymentMethods' | 'taxes' | 'numberFormats';

const BASE: Record<SettingsImportKind, string> = {
  paymentTerms: '/v1/settings/payment-terms',
  paymentMethods: '/v1/payment-methods',
  taxes: '/v1/taxes',
  numberFormats: '/v1/settings/number-formats',
};

export interface SettingsImportPreview {
  kind: string;
  precision: number;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  canImport: boolean;
  columns: Array<{ key: string; title: string; type: string }>;
  rows: Array<{
    rowNumber: number;
    values: Record<string, string | number | boolean | null>;
    errors: Array<{ field: string | null; message: string }>;
  }>;
  previewToken: string | null;
}

type Envelope<T> = { code: number; message: string; data: T };

export async function downloadSettingsImportTemplate(kind: SettingsImportKind): Promise<void> {
  const response = await apiClient.get<Blob>(`${BASE[kind]}/import/template`, {
    responseType: 'blob',
  });
  const url = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${kind}-template.xlsx`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function previewSettingsImport(
  kind: SettingsImportKind,
  file: File
): Promise<SettingsImportPreview> {
  const body = new FormData();
  body.append('file', file);
  const response = await apiClient.post<Envelope<SettingsImportPreview>>(
    `${BASE[kind]}/import`,
    body
  );
  return response.data.data;
}

export async function commitSettingsImport(
  kind: SettingsImportKind,
  file: File,
  previewToken: string
): Promise<{ imported: number; importedLines: number; failed: number }> {
  const body = new FormData();
  body.append('file', file);
  body.append('previewToken', previewToken);
  const response = await apiClient.post<
    Envelope<{ imported: number; importedLines: number; failed: number }>
  >(`${BASE[kind]}/commit/import`, body);
  return response.data.data;
}
