export interface MasterImportColumn {
  key: string;
  title: string;
}

export interface MasterImportRowError {
  field: string;
  message: string;
}

export interface MasterImportRow {
  rowNumber: number;
  values: Record<string, unknown>;
  errors: MasterImportRowError[];
}

export interface MasterImportPreview {
  kind: string;
  precision: string | number;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  canImport: boolean;
  columns: MasterImportColumn[];
  rows: MasterImportRow[];
  previewToken?: string;
  totalInvoices?: number;
  invoices?: Array<{ transactionNumber: string; total: number; lineCount: number }>;
  warnings?: Array<{
    account: string;
    invoiceBalance: number;
    openingBalance: number;
    message: string;
  }>;
}

export interface MasterImportResult {
  imported: number;
  importedLines?: number;
  failed: number;
}
