import apiClient from '@/lib/http/apiClient';
import { API_ACCOUNT } from '@/lib/http/endpoints';
import type { BalanceLine } from '../domain/openingBalanceRules';
import type {
  OpeningBalanceImportApplied,
  OpeningBalanceImportPreview,
} from '../domain/openingBalanceImport';

export const downloadOpeningBalanceTemplate = async (balances: BalanceLine[]): Promise<Blob> => {
  const response = await apiClient.post<Blob>(
    API_ACCOUNT.OPENING_BALANCE_IMPORT_TEMPLATE,
    { balances },
    { responseType: 'blob' }
  );
  return response.data;
};

export const previewOpeningBalanceImport = async (
  file: File
): Promise<OpeningBalanceImportPreview> => {
  const body = new FormData();
  body.append('file', file);
  const response = await apiClient.post<{ data: OpeningBalanceImportPreview }>(
    API_ACCOUNT.OPENING_BALANCE_IMPORT,
    body
  );
  return response.data.data;
};

export const applyOpeningBalanceImport = async (
  file: File,
  previewToken: string
): Promise<OpeningBalanceImportApplied> => {
  const body = new FormData();
  body.append('file', file);
  body.append('previewToken', previewToken);
  const response = await apiClient.post<{ data: OpeningBalanceImportApplied }>(
    API_ACCOUNT.OPENING_BALANCE_IMPORT_APPLY,
    body
  );
  return response.data.data;
};
