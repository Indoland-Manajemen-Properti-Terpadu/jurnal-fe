import type { BudgetLine } from './budget';

export type BudgetImportRow = {
  rowNumber: number;
  values: Record<string, string | number | null>;
  errors: { field: string; message: string }[];
};

export type BudgetImportPreview = {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  canApply: boolean;
  canImport: boolean;
  previewToken: string | null;
  precision: number;
  columns: { key: string; title: string; type: string }[];
  rows: BudgetImportRow[];
};

export type BudgetImportApplied = {
  replaceAll: false;
  applied: number;
  lines: BudgetLine[];
  precision: number;
};

export const BUDGET_IMPORT_MAX_BYTES = 5 * 1024 * 1024;

export function budgetImportFileIssue(file: File): 'type' | 'size' | null {
  if (!/\.(xlsx|csv)$/i.test(file.name)) return 'type';
  if (file.size > BUDGET_IMPORT_MAX_BYTES) return 'size';
  return null;
}

export function mergeBudgetImportLines(
  current: BudgetLine[],
  imported: BudgetLine[]
): BudgetLine[] {
  const accounts = new Set(imported.map((line) => line.account));
  return [...current.filter((line) => !accounts.has(line.account)), ...imported];
}
