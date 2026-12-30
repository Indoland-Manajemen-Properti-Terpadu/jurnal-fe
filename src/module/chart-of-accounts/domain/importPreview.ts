import type { AccountImportItem, WrongDataItem } from './settingAccount';

export type ImportFilter = 'all' | 'valid' | 'invalid';

export interface ImportPreviewRow {
  item: AccountImportItem;
  isValid: boolean;
  errors?: string[];
  errorFields?: string[];
}

/** Valid rows first, then invalid ones, filtered by status and by a code, name or category search. */
export const buildImportPreviewRows = (
  correct: AccountImportItem[],
  wrong: WrongDataItem[],
  wrongMessages: string[][],
  filter: ImportFilter,
  searchQuery: string
): ImportPreviewRow[] => {
  const messages = wrongMessages.flat();
  const rows: ImportPreviewRow[] = [
    ...correct.map((item) => ({ item, isValid: true })),
    ...wrong.map((entry) => ({
      item: entry.item,
      isValid: false,
      // The server writes "Baris 6, ..."; older answers wrote "Row 6, ...".
      errors: messages.filter((message) =>
        new RegExp(`^(Baris|Row) ${entry.item.rowNumber},`).test(message)
      ),
      errorFields: entry.errorItem,
    })),
  ].sort((a, b) => (a.item.rowNumber ?? 0) - (b.item.rowNumber ?? 0));

  return rows.filter((row) => {
    if (filter === 'valid' && !row.isValid) return false;
    if (filter === 'invalid' && row.isValid) return false;

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const code = String(row.item.accountNumber || '').toLowerCase();
      const name = String(row.item.name || '').toLowerCase();
      const category = String(row.item.categoryName || '').toLowerCase();
      return code.includes(query) || name.includes(query) || category.includes(query);
    }
    return true;
  });
};
