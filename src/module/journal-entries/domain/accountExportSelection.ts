import { format } from 'date-fns';
import type { JournalEntryByAccount } from './journalEntry';
import { filterEntries } from './entryFilter';

export interface AccountExportSelection {
  rows: JournalEntryByAccount[];
  startDate: string;
  endDate: string;
  search?: string;
}

/** Dates sent to the file endpoint cover exactly the period shown before text filtering. */
export const accountExportSelection = (
  entries: JournalEntryByAccount[],
  search: string,
  dateRange: { from: string | null; to: string | null },
  reportPeriod?: { from: string; to: string }
): AccountExportSelection | null => {
  const rows = filterEntries(entries, search, dateRange);
  if (rows.length === 0) return null;

  const dates = entries
    .map((entry) => new Date(entry.transactionDate))
    .filter((date) => !Number.isNaN(date.getTime()))
    .map((date) => format(date, 'yyyy-MM-dd'));
  if (dates.length === 0) return null;
  const startDate = dateRange.from ?? reportPeriod?.from ?? dates.reduce((a, b) => (a < b ? a : b));
  const endDate = dateRange.to ?? reportPeriod?.to ?? dates.reduce((a, b) => (a > b ? a : b));

  return { rows, startDate, endDate, ...(search.trim() ? { search: search.trim() } : {}) };
};
