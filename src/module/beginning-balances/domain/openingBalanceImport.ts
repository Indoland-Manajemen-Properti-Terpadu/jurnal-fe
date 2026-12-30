import type { OpeningRow } from './beginningBalance';

export interface OpeningBalanceImportError {
  field: string;
  message: string;
}

export interface OpeningBalanceImportRow {
  rowNumber: number;
  /** An amount the server could not read stays as the text written in the file. */
  values: { accountNumber?: string; debit?: number | string; credit?: number | string };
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

/** The file fills accounts the table does not list, so applying it would lose their amounts. */
export class UnknownOpeningAccountsError extends Error {
  constructor(readonly count: number) {
    super('Opening balance import has accounts that are not in the table');
    this.name = 'UnknownOpeningAccountsError';
  }
}

/** Apply only the server's complete replacement, including zero for omitted accounts. */
export const replaceOpeningRows = (
  rows: OpeningRow[],
  result: OpeningBalanceImportApplied
): OpeningRow[] => {
  if (result.replaceAll !== true) throw new Error('Opening balance replacement is incomplete');
  const byId = new Map(result.balances.map((line) => [line.account, line]));
  const known = new Set(rows.map((row) => row.id));
  const unknown = [...byId.values()].filter(
    (line) => !known.has(line.account) && (line.debit !== 0 || line.credit !== 0)
  );
  if (unknown.length > 0) throw new UnknownOpeningAccountsError(unknown.length);
  return rows.map((row) => ({
    ...row,
    debit: byId.get(row.id)?.debit ?? 0,
    credit: byId.get(row.id)?.credit ?? 0,
  }));
};
