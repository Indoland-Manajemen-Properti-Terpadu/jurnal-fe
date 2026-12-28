export const ASSET_IMPORT_LIMITS = {
  maxBytes: 5 * 1024 * 1024,
  maxRows: 5000,
  extensions: ['.xlsx', '.csv'],
} as const;

export type AssetImportError = { field: string; message: string };
export type AssetImportWarning = { field: string; message: string };

export type AssetImportRow = {
  row: number;
  code: string;
  name: string;
  categoryName: string;
  acquisitionDate: string | null;
  acquisitionCost: number | null;
  accumulatedDepreciation: number;
  bookValue: number | null;
  catchUp: number;
  status: 'pending' | 'active' | 'fully_depreciated';
  errors: AssetImportError[];
  warnings: AssetImportWarning[];
};

export type AssetImportPreview = {
  precision: number;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  canImport: boolean;
  canSave: boolean;
  previewToken: string | null;
  rows: AssetImportRow[];
  summary: {
    acquisitionCost: number;
    accumulatedDepreciation: number;
    bookValue: number;
    catchUpDepreciation: number;
  };
  warningRows: number;
};

export type AssetImportResult = {
  imported: number;
  importedLines: number;
  failed: number;
  assets: Array<{ id: string; code: string; catchUp: number }>;
  summary: AssetImportPreview['summary'];
};

export type AssetImportFailure = {
  message: string;
  details: Array<{ row: number; field?: string; message: string }>;
  status?: number;
  code?: string;
  uncertain: boolean;
};

export const assetImportFileError = (file: File): 'type' | 'size' | null => {
  const extension = `.${file.name.split('.').pop()?.toLowerCase() ?? ''}`;
  if (!ASSET_IMPORT_LIMITS.extensions.includes(extension as '.xlsx' | '.csv')) return 'type';
  if (file.size > ASSET_IMPORT_LIMITS.maxBytes) return 'size';
  return null;
};
