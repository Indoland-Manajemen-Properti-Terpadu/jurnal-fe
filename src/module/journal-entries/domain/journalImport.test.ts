import { describe, expect, it } from 'vitest';
import {
  groupJournalImportPages,
  journalImportFileError,
  MAX_JOURNAL_IMPORT_BYTES,
  type JournalImportRow,
} from './journalImport';

describe('journalImportFileError', () => {
  it('accepts Excel and CSV through 5 MB', () => {
    expect(journalImportFileError(new File(['x'], 'batch.XLSX'))).toBeNull();
    expect(journalImportFileError(new File(['x'], 'batch.csv'))).toBeNull();
  });

  it('rejects another type and an oversized file', () => {
    expect(journalImportFileError(new File(['x'], 'batch.pdf'))).toBe('type');
    expect(
      journalImportFileError({ name: 'batch.xlsx', size: MAX_JOURNAL_IMPORT_BYTES + 1 } as File)
    ).toBe('size');
  });
});

it('keeps non-adjacent rows of one journal together across preview pages', () => {
  const row = (number: number, journalCode: string) =>
    ({ row: number, journalCode, errors: [] }) as unknown as JournalImportRow;
  const pages = groupJournalImportPages(
    [row(6, 'J1'), row(7, 'J2'), row(8, 'J1'), row(9, 'J2')],
    2
  );
  expect(pages.map((page) => page.map((item) => item.row))).toEqual([
    [6, 8],
    [7, 9],
  ]);
});
