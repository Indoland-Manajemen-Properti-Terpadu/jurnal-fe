export interface AccountImportItem {
  id?: number | string;
  accountNumber: string;
  name: string;
  categoryID?: string | number;
  category?: string;
  categoryName?: string;
  amount?: number | string;
  rowNumber?: number;
  isContra?: boolean;
  isContraText?: string;
  defaultTaxName?: string | null;
  defaultTaxText?: string;
  headAccountNumber?: string | null;
  desc?: string | null;
}

export interface WrongDataItem {
  item: AccountImportItem;
  errorItem?: string[];
}

export interface AccountImportParsedData {
  totalData: AccountImportItem[];
  correctData: AccountImportItem[];
  wrongData: WrongDataItem[];
  wrongMessages: string[][];
  summary: {
    totalRows: number;
    validRows: number;
    invalidRows: number;
    canImport: boolean;
    previewToken: string | null;
  };
}

export interface AccountImportApiResponse {
  code?: number;
  message?: string;
  data?: Array<Record<string, unknown>> | Record<string, unknown>;
}

export interface CommitImportPayload {
  file: File;
  previewToken: string;
}

export interface AccountImportResult {
  imported: number;
  importedLines: number;
  failed: number;
}

export type SettingAccountAction = 'import' | 'export' | 'restore';
