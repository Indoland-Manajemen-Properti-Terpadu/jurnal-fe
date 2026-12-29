import { format } from 'date-fns';
import type { JournalEntryByAccount } from './journalEntry';

/**
 * The search box matches the entry number, the memo, or any line description, account name or
 * account number. The date filter includes both ends of the selected range.
 */
export const filterEntries = (
  entries: JournalEntryByAccount[],
  searchQuery: string,
  dateRange: { from: string | null; to: string | null }
): JournalEntryByAccount[] =>
  entries.filter((item) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesQuery =
      !q ||
      (item.transactionNumber !== undefined &&
        String(item.transactionNumber).toLowerCase().includes(q)) ||
      (item.referenceNumber && item.referenceNumber.toLowerCase().includes(q)) ||
      (item.notes && item.notes.toLowerCase().includes(q)) ||
      item.transactionDetail?.some(
        (td) =>
          td.description?.toLowerCase().includes(q) ||
          td.account?.name?.toLowerCase().includes(q) ||
          td.account?.accountNumber?.toLowerCase().includes(q)
      );

    const day = item.transactionDate ? format(new Date(item.transactionDate), 'yyyy-MM-dd') : '';
    const matchesDate =
      (!dateRange.from || day >= dateRange.from) && (!dateRange.to || day <= dateRange.to);

    return Boolean(matchesQuery && matchesDate);
  });
