export interface JournalImportErrorDetail {
  row: number;
  field: string;
  message: string;
}

export interface JournalImportRow {
  row: number;
  journalCode: string;
  transactionNumber: null;
  transactionDate: string;
  accountNumber: string;
  description: string;
  notes: string;
  debit: number;
  credit: number;
  errors: JournalImportErrorDetail[];
}

export interface JournalImportPreview {
  precision: number;
  rows: JournalImportRow[];
  totalRows: number;
  validRows: number;
  invalidRows: number;
  totalTransactions: number;
  validTransactions: number;
  invalidTransactions: number;
  canImport: boolean;
  previewToken: string | null;
}

export interface JournalImportResult {
  imported: number;
  importedLines: number;
  journals: Array<{ journalCode: string; id: string; transactionNumber: number }>;
}

export const MAX_JOURNAL_IMPORT_BYTES = 5 * 1024 * 1024;

export const journalImportFileError = (file: File): 'type' | 'size' | null => {
  if (!/\.(xlsx|xls|csv)$/i.test(file.name)) return 'type';
  if (file.size > MAX_JOURNAL_IMPORT_BYTES) return 'size';
  return null;
};

/** Keep every line of a journal together when a preview spans multiple pages. */
export const groupJournalImportPages = (
  rows: JournalImportRow[],
  pageSize = 100
): JournalImportRow[][] => {
  const groups = new Map<string, JournalImportRow[]>();
  rows.forEach((row) => {
    const group = groups.get(row.journalCode);
    if (group) {
      group.push(row);
    } else {
      groups.set(row.journalCode, [row]);
    }
  });
  const pages: JournalImportRow[][] = [];
  let page: JournalImportRow[] = [];
  groups.forEach((group) => {
    if (page.length && page.length + group.length > pageSize) {
      pages.push(page);
      page = [];
    }
    page.push(...group);
  });
  if (page.length) pages.push(page);
  return pages;
};
