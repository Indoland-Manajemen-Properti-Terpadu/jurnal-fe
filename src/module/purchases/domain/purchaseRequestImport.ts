export const PURCHASE_REQUEST_IMPORT_MAX_BYTES = 5 * 1024 * 1024;

export type PurchaseRequestImportFileIssue = 'empty' | 'size' | 'type';
export type PurchaseRequestImportFilter = 'all' | 'invalid';

export interface PurchaseRequestImportColumn {
  key: string;
  title: string;
}

export interface PurchaseRequestImportRowError {
  field: string;
  message: string;
}

export interface PurchaseRequestImportRow {
  rowNumber: number;
  values: Record<string, unknown>;
  errors: PurchaseRequestImportRowError[];
}

export interface PurchaseRequestImportPreview {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  totalRequests: number;
  canImport: boolean;
  columns: PurchaseRequestImportColumn[];
  rows: PurchaseRequestImportRow[];
  previewToken: string | null;
}

export interface PurchaseRequestImportResult {
  imported: number;
  importedLines: number;
  failed: number;
  requests: {
    id: string;
    transactionNumber: string;
    status: 'DRAFT';
  }[];
}

export const purchaseRequestImportFileIssue = (
  file: File
): PurchaseRequestImportFileIssue | null => {
  if (file.size === 0) return 'empty';
  if (file.size > PURCHASE_REQUEST_IMPORT_MAX_BYTES) return 'size';
  if (!/\.(xlsx|csv)$/i.test(file.name)) return 'type';
  return null;
};
