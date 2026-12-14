import apiClient from '@/lib/http/apiClient';
import { API_ACCOUNT } from '@/lib/http/endpoints';
import { t } from '@/i18n';
import {
  AccountImportApiResponse,
  AccountImportParsedData,
  CommitImportPayload,
  AccountImportResult,
} from '../domain/settingAccount';

/**
 * Trigger file download directly in browser
 */
export const triggerBrowserDownload = (blob: Blob, filename: string) => {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
};

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/**
 * Fetch a file as a blob. The default client throws on an HTTP error, so an error body is never
 * saved as a spreadsheet (R7); the status check covers a client that resolves anyway.
 */
const fetchFile = async (
  url: string,
  emptyMessage: string
): Promise<{ blob: Blob; name?: string }> => {
  const response = await apiClient.get<Blob>(url, { responseType: 'blob' });
  if (!response?.data || response.status >= 400) {
    throw new Error(emptyMessage);
  }
  const contentType = (response.headers?.['content-type'] as string) || XLSX_TYPE;
  const disposition = response.headers?.['content-disposition'] as string | undefined;
  const name = disposition?.match(/filename\*?=(?:UTF-8''|"?)([^";]+)/i)?.[1];
  return { blob: new Blob([response.data], { type: contentType }), name };
};

/**
 * Download official Account Import Template (Excel / CSV)
 */
export const downloadAccountImportTemplate = async (): Promise<void> => {
  const { blob, name } = await fetchFile(
    API_ACCOUNT.GET_IMPORT_TEMPLATE_ACCOUNT,
    t('settings.error.templateDownload', undefined, 'chartOfAccounts')
  );
  triggerBrowserDownload(blob, name || 'account-import-template.xlsx');
};

/**
 * Upload Account Import file for server validation and preview parsing
 */
export const uploadAccountImportFile = async (file: File): Promise<AccountImportParsedData> => {
  const formData = new FormData();
  formData.append('attachments', file);

  const response = await apiClient.post<AccountImportApiResponse>(
    API_ACCOUNT.POST_IMPORT_ACCOUNT,
    formData
  );

  const rawData = response.data?.data;
  const parts: Record<string, unknown> = Array.isArray(rawData)
    ? Object.assign({}, ...rawData)
    : rawData || {};
  const summary = parts.summary as AccountImportParsedData['summary'] | undefined;
  return {
    totalData: (parts.totalData as AccountImportParsedData['totalData']) || [],
    correctData: (parts.correctData as AccountImportParsedData['correctData']) || [],
    wrongData: (parts.wrongData as AccountImportParsedData['wrongData']) || [],
    wrongMessages: (parts.wrongMessages as AccountImportParsedData['wrongMessages']) || [],
    summary: {
      totalRows: summary?.totalRows ?? 0,
      validRows: summary?.validRows ?? 0,
      invalidRows: summary?.invalidRows ?? 0,
      canImport: summary?.canImport === true,
      previewToken: summary?.previewToken || null,
    },
  };
};

/**
 * Commit the validated accounts data to persist into the system
 */
export const commitAccountImport = async (
  payload: CommitImportPayload
): Promise<AccountImportResult> => {
  const formData = new FormData();
  formData.append('attachments', payload.file);
  formData.append('previewToken', payload.previewToken);
  const response = await apiClient.post<{ data: AccountImportResult }>(
    API_ACCOUNT.POST_COMMIT_IMPORT_ACCOUNT,
    formData
  );
  return response.data.data;
};

/**
 * Export all Chart of Accounts into Excel / file
 */
export const downloadAccountExport = async (): Promise<void> => {
  const { blob } = await fetchFile(
    API_ACCOUNT.GET_EXPORT_ACCOUNT,
    t('settings.error.exportDownload', undefined, 'chartOfAccounts')
  );
  const today = new Date().toISOString().split('T')[0];
  triggerBrowserDownload(blob, `Bagan_Akun_${today}.xlsx`);
};

export interface AccountResetStatus {
  canReset: boolean;
  reason?: string;
}

/** Ask the server for this site's reset eligibility before enabling the action. */
export const getAccountResetStatus = async (): Promise<AccountResetStatus> => {
  const response = await apiClient.get<{ data?: AccountResetStatus }>(
    API_ACCOUNT.GET_RESET_ACCOUNT_STATUS
  );
  const status = response.data?.data;
  if (typeof status?.canReset !== 'boolean') {
    throw new Error('Account reset status unavailable');
  }
  return status;
};

/**
 * Reset Chart of Accounts back to default standard configuration
 */
export const resetAccountsToDefault = async (): Promise<unknown> => {
  const response = await apiClient.post(API_ACCOUNT.POST_RESET_ACCOUNT);
  return response.data;
};
