import type { OpeningRow } from './beginningBalance';

export interface OpeningBalanceImportError {
  field: string;
  message: string;
}

export interface OpeningBalanceImportRow {
  rowNumber: number;
  values: { accountNumber?: string; debit?: number; credit?: number };
  errors: OpeningBalanceImportError[];
}

export interface OpeningBalanceImportPreview {
  kind: 'OPENING_BALANCE';
  precision: number;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  canApply: boolean;
  canImport: boolean;
  rows: OpeningBalanceImportRow[];
  summary: { totalDebit: number; totalCredit: number; difference: number };
  previewToken: string | null;
}

export interface OpeningBalanceImportApplied {
  replaceAll: true;
  applied: number;
  balances: Array<{ account: string; debit: number; credit: number }>;
}

/** Apply only the server's complete replacement, including zero for omitted accounts. */
export const replaceOpeningRows = (
  rows: OpeningRow[],
  result: OpeningBalanceImportApplied
): OpeningRow[] => {
  if (result.replaceAll !== true) throw new Error('Opening balance replacement is incomplete');
  const byId = new Map(result.balances.map((line) => [line.account, line]));
  return rows.map((row) => ({
    ...row,
    debit: byId.get(row.id)?.debit ?? 0,
    credit: byId.get(row.id)?.credit ?? 0,
  }));
};
