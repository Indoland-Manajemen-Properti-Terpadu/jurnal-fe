import type { JournalEntryByAccount } from './journalEntry';
import { accountExportSelection } from './accountExportSelection';

const entry = (id: string, date: string, notes: string): JournalEntryByAccount => ({
  id,
  transactionDate: new Date(date),
  transactionNumber: Number(id),
  notes,
  transactionDetail: [],
  status: 'ACTIVE',
  amount: 0,
  credit: 0,
  debit: 0,
  balance: 0,
  attachments: [],
  site: 'site',
  createdAt: date,
  updatedAt: date,
});

it('uses all loaded dates and limits totals to matching rows', () => {
  const rows = [
    entry('1', '2026-11-01T12:00:00', 'setoran'),
    entry('2', '2026-11-15T12:00:00', 'sewa'),
    entry('3', '2026-11-30T12:00:00', 'sewa'),
  ];
  const selection = accountExportSelection(rows, ' sewa ', { from: null, to: null });
  expect(selection).toMatchObject({
    startDate: '2026-11-01',
    endDate: '2026-11-30',
    search: 'sewa',
  });
  expect(selection?.rows.map((row) => row.id)).toEqual(['2', '3']);
});

it('sends the selected range and keeps the report period as a fallback', () => {
  const rows = [entry('1', '2026-11-15T12:00:00', 'sewa')];
  expect(
    accountExportSelection(
      rows,
      '',
      { from: null, to: null },
      { from: '2026-11-01', to: '2026-11-30' }
    )
  ).toMatchObject({ startDate: '2026-11-01', endDate: '2026-11-30' });
  expect(accountExportSelection(rows, '', { from: '2026-11-10', to: '2026-11-20' })).toMatchObject({
    startDate: '2026-11-10',
    endDate: '2026-11-20',
  });
  expect(
    accountExportSelection(
      rows,
      '',
      { from: '2026-11-10', to: null },
      { from: '2026-11-01', to: '2026-11-30' }
    )
  ).toMatchObject({ startDate: '2026-11-10', endDate: '2026-11-30' });
  expect(accountExportSelection(rows, 'tidak ada', { from: null, to: null })).toBeNull();
});
