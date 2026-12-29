# journal-entries

Creates, lists and shows manual general journal entries (double entry). It is the core accounting module: every other ledger screen reads what is posted here.

## PRO-151 Excel import

Jurnal Umum offers Import Excel with `JP-GL:create`; template download requires `JP-GL:read`. The importer accepts `.xlsx`, `.xls` and `.csv` up to 5 MB. Preview groups rows by file-local `journalCode`, shows row and transaction counts and per-row errors, and keeps every journal together across pages. Save requires the server's `canImport`, zero invalid rows, an original File, and a nonempty `previewToken`. Commit sends that same File and token as multipart; the result maps each group code to its allocated system journal number. No frontend balance calculation decides validity. Successful import refreshes journal and account queries. A 400 requires preview again; 409 explains the completed import; an unknown network result asks the user to check the list. Imported journal details may include `importInfo`.

## Routes

- `/result-reports/business-overview/journal-entry` (`routes.journalEntries.main`): opens from the report center (Laporan Keuangan, section Buku & Jurnal); it has no sidebar item of its own. The old `/journal-entries` address redirects here (`legacyPaths.journalEntries`). Page:: `JournalHistoryPage`, the **Jurnal Umum** (general journal): every posted journal across all accounts, in date order. Needs the read right of menu `JP-GL`. Server-side filters, sort and paging; the filters live in the address (`page`, `limit`, `sort`, `from`, `to`, `status`, `type`, `source`, `tag`, `q`) so a view can be shared and reloaded (`filtersFromParams` / `filtersToParams` in `domain/journalHistory.ts`). Row click opens the detail; the chevron expands the debit and credit lines; the row's action menu holds "view details" and, only when the entry can be voided (`voidGate`: not `VOID`, not `REVERSAL`, `canVoid` true) and the person holds the delete right of `JP-GL`, "void"; otherwise the void item is not shown (the detail page still explains `voidBlockedReason`).
- The list table has the columns date, journal number (struck through when the entry is void), total, **Tipe** and the row menu; each row opens to its debit and credit lines. The Tipe column shows the source of the entry (`sourceType`: Manual for one typed by hand, otherwise the module that posted it, made readable); only its header was renamed from Sumber. There is no accounts column and no status column (a void entry shows only as a struck-through number), and the toolbar has only the period and the search (no account picker); the `status`, `type` and `source` filters still work from the address.
- `/general-journal/add-transaction-journal` (`routes.journalEntries.add`): `AddJournalEntryPage`.
- `/general-journal/detail-transaction-journal/:idTransaction` (`routes.journalEntries.detail`): `JournalEntryDetailPage` (view, print, PDF/Excel export, void, and "Batalkan Pencocokan" (Un-Reconcile) when `GET /v1/reconciliation/matches?journalId=` returns an active match; see `reconciliation-match`).
- The per-account list of entries (`JournalEntriesTable`) renders inside the account detail page (`account-ledger`, `LedgerTransactionsPanel`).

## Public API (`index.ts`)

`AddJournalEntryPage`, `JournalEntryDetailPage`, `JournalEntriesTable`, `useJournalEntriesByAccount`, `useVoidJournalEntries`, `useTransactionStore` (the form draft), `useFileStore` (the dropped file, also used by the bank statement import), `useFilterTransaction` (search and date filter of the list), type `JournalEntryByAccount`.

## Endpoints

- `POST /v1/journal` create. Multipart body built by `toCreateFormData`; transaction details and tags are JSON fields, and each file is sent in an `attachments` field. Any HTTP 2xx response counts as success.
- `GET /v1/journal` the general journal list. Query: `page`, `limit` (1-100), `sortBy` (`transactionDate|transactionNumber|createdAt[:asc|desc]`), `startDate`, `endDate` (`YYYY-MM-DD`), `status` (`ACTIVE|VOID|REVERSAL`, repeated), `transactionType` (`DEFAULT|OPENING_BALANCE|EXPENSE|CLOSING`), `source` (`manual|system`), `tags` (id, repeated), `search`. Answer `data: { results, page, limit, totalPages, totalResults }`; each result has `transactionDetail` lines, `totalDebit`, `totalCredit`, `sourceType` (`null` = manual), `canVoid`, `voidBlockedReason` (`journalHistoryMapper.ts`). Query key `['journal_history', filters]`, refreshed after a void.
- `GET /v1/journal/account/:idAccount` entries of an account (several response shapes, `toEntriesByAccount`). The server pages it (10 by default), so the client asks `?limit=100` and reads every page (`toTotalPages`); it used to stop at page 1, which hid older entries and made the ledger's journal count and the table wrong for any account with more than 10 entries. The endpoint accepts only `page`, `limit` and `sortBy` (no search, date or status filter: the validator rejects them), so the search and the date filter stay in the browser (`filterEntries`) and the table pages the filtered list on the client (`paginate`, 25 rows by default, 10/25/50/100; the footer shows only above 10 rows). Moving to server paging needs the backend to accept those filters first.
- `GET /v1/journal/detail/:id` one entry.
- `GET /v1/journal/detail/:id/export/pdf|xlsx` downloads one journal with its lines and totals. The detail export is disabled when the entry has no lines.
- `GET /v1/journal/account/:idAccount/export/pdf|xlsx` downloads every matching account row without pagination. It requires `startDate` and `endDate` (`YYYY-MM-DD`) and accepts `search`. The frontend sends the selected date range, falling back to the active report period or the earliest and latest loaded entry dates for an unset bound. The export button is disabled when the active search or date range has no rows. The server can reject an empty export or more than 2,000 PDF / 10,000 Excel rows with 400.
- `POST /v1/journal/:id/void` void: the original becomes status `VOID` and a `REVERSAL` entry is written. The detail response carries `canVoid` and `voidBlockedReason`.
- `GET /v1/tags?page=` and `POST /v1/tags` tags used by the form.

## Detail page

The header line under the title shows only the date, a Dibatalkan or Jurnal Pembalik marker when it applies, and the tags; entity, type and balance live on the cards below. Every card (lines, memo, entity and audit, supporting documents) opens with the shared `DetailCardHeader` (`@/components/DetailCardHeader`): an icon, the title and one short line, as on the sales detail. The lines table names an account as "code · name" (`1-10108 · Piutang Lainnya`) with its category on the line below, and uses a native scroll container so no empty band sits under the Total row.

## Domain rules (`domain/journalRules.ts`, tested)

- I1: a new journal saves only if every row has an account and an amount and total debit equals total credit exactly (`isJournalBlocked`, through `@/lib/accounting`). The two-row minimum is enforced by the remove button of the form, not by the gate (as before).
- I2: a row holds one side only. The opposite input is disabled while one side has an amount; the validation card flags a row with both (`holdsBothSides`, `validateDraft`).
- I8: the same account cannot be debited on one row and credited on another (`hasSameAccountOnBothSides`): the validation card shows "Akun debit dan kredit tidak boleh sama" and the save stays blocked (`isJournalBlocked`). A single row holding both sides stays I2. The backend does not check this yet.
- The user's own proof number (text, for example "BKK-2026-001") is the **reference number**, sent as `referenceNumber` (`normalizeReferenceNumber`, at most 50 characters, optional). The system number `transactionNumber` is always automatic: the backend keeps it a number on purpose (the next number is the largest plus one, the list sorts and searches it as a number), so it answers 400 for text. Until PRO-79 the form offered a digits-only "Nomor Transaksi" field that sent `transactionNumber`; that field is gone. Checked live 2026-11-16 (Demo Site, journal "Uji FE", Rp 1): `POST /v1/journal` takes `referenceNumber` and `GET /v1/journal`, `GET /v1/journal/detail/:id` and `GET /v1/journal/account/:id` return it, `GET /v1/journal?search=` finds it. The detail page shows it under the facts, the journal list and the account's entries show it under the number, and the account's entry search matches it. The reference number must be unique (backend, PRO-80): a second journal with the same one answers 400 "Nomor transaksi sudah digunakan: …", and the form shows that as a plain message under the field and in the toast (`isReferenceTakenError`). Checked live 2026-11-17.
- A line holds at most Rp 9.999.999.999.999 (`MAX_JOURNAL_AMOUNT`): beyond about 2^53 cents a number loses its cents, so the field refuses more digits (`clampBehavior="strict"`) and `parseAmountInput` caps what it is given. The lines subtitle says so.
- The entry date is checked as soon as it is picked (`useDateLock` from `@/module/period-closing`, `GET /v1/accounting-periods/check`): a day inside a locked period or a closed book shows an orange notice naming the period, a failed row in the verification card ("Tanggal tidak berada di periode terkunci"), and keeps the save disabled. While the check loads or if it fails the day counts as open, since the server still refuses the entry.
- After a save the page goes to the general journal (`routes.journalEntries.main`), as its "Kembali ke Jurnal Umum" button does; it used to open the chart of accounts.
- I3: the detail view shows "balanced" when debit and credit are equal after rounding to the cent (`isDetailBalanced`). Create is exact, the view is tolerant: kept, documented.
- I7: opening-balance rows (`transactionNumber === 0`) cannot be selected for deletion in the list.
- Amounts typed in the form are rounded half up to the cent (`parseAmountInput`, was `Number(value) || 0`) and summed on integer minor units, so totals have no float drift.

## State

`useTransactionStore` (rows, notes, totals), `useFileStore`, `useFilterTransaction`: Zustand, in `presentation/store`. TanStack Query keys: `['transaction_by_account', id, {sortBy}]` (list), `['detail_transaction', id]`, `['tags', page]`.

## i18n

Namespace `journalEntries` (`id` and `en`, parity test in `src/i18n/locales/journalEntries.test.ts`).

## Behavior changes of the migration

- R3: the default `apiClient` is used, so failures reach TanStack Query. Before, failed deletes and tag calls showed a green success toast because the legacy helpers swallowed the error. Bulk void refreshes the lists on success and on failure, because part of the batch may have gone through.
- R5: the dead invalidation `journal_transactions` after create now refreshes `transaction_by_account`; the reconciliation candidate list got its own key `transaction_by_account_reconcile` (and the match mutation invalidates it).
- `CustomDropzone` no longer reads `useFileStore` itself (shared components must not depend on modules): the page passes `files` and `onRemoveFile`.
- Form totals no longer concatenate strings when a field was focused while empty; they sum on minor units.

## Known gaps (documented, not changed)

- Bulk void is not atomic: the entries are voided one after the other (a parallel batch that partly fails makes the backend answer 500), a failure does not stop the rest, and the toast says how many went through. The list rows carry `canVoid`; a row the server will not void (reconciled, already void, a reversal, petty cash) has no checkbox (`voidGate`).
- Journals posted by a sale or a sale payment come with `canVoid: false` and a reason from the server (PRO-98, checked on the sandbox 2026-11-20), so `voidGate` follows the server like for any other entry. An earlier client rule on `sourceType` was removed.
- Not enforced: future date guard, posting to header or archived accounts, journal edit (the backend has no update endpoint; an entry can only be voided).
- The dropzone accepts 5 MB (the component default) while the hint says 30 MB.
- Typing a decimal point can clear the field: the controlled NumberInput maps a zero value to an empty string.
- `/general-journal/detail-transaction-journal` ignores `?tab=`.
- Ambient type `JournalTransactionTable` (used by the mock `CashMapping`) moved into `chart-of-accounts` (`CashMapping.tsx`) when `GeneralJournal` was removed.

## Detail screen

`JournalEntryDetailPage`: the shared `ModuleHeader` (number as title, a meta line with date, entity, type, balanced state and tags; back, print, void), one `SummaryBar` (total debit, total credit, balance state, number of lines), the lines table and the memo on the left, the facts of the entry (including the system id, shortened with a copy button) and the attachments on the right. Debit and credit share one neutral colour; red is only for a real difference.

There is no edit: the backend has no update endpoint, so a wrong entry is corrected by voiding it and posting a new one. "Batalkan Jurnal" shows only when `canVoid === true` (`voidGate` in `domain/journalVoid.ts`); otherwise a notice shows `voidBlockedReason`, or says the entry is already cancelled (`VOID`, linking to its reversal) or is itself a reversal (`REVERSAL`). The confirm modal states that nothing is deleted. `useVoidJournalEntry` refreshes the ledger lists, details, `['accounts']` and `['detail_account']`. `JournalEntryDetailPage.test.tsx` pins the gate and the confirm step.

`GET /v1/journal/detail/:id` sends `tags` as a LIST OF TAG OBJECTS (`{ id, site, name, color, ... }`, `[]` when none), not a string. The screen used to render `entry.tags` directly and crashed with "Objects are not valid as a React child" on any entry that had a tag (a cash/bank one among them); `domain/journalTags.ts` (`tagNames`) turns the list, a string or the old "-" into names and `JournalEntryTags.test.tsx` pins it.

## Add screen layout

Standard B page: header with the back button, then a form column (transaction info, journal lines, memo and attachments, all flat cards with one icon colour) and a sticky right column with the verification checklist and, under it, the save button (one primary action; the header already has the way back, so there is no second cancel button). The four metric cards above the form were removed: they repeated the totals. The totals sit in the footer of the lines table, under their columns, with a dot and a word for the state (balanced / difference / empty); debit and credit share one neutral colour, red is kept for the difference and its hint only. The double-entry guide is a closed accordion. Column widths (account 6, description 6, debit 5, credit 5 of 24) are the same in the header row, the rows and the totals so amounts do not get cut.

## Report layout

`JournalHistoryPage` follows the report page standard (`docs/ui-guidelines.md`, Standard C): `ReportPageHeader`, `ReportToolbar` and `ReportSearchInput` from `@/module/reports`. A list with no dates in the address shows this month (`withDefaultPeriod`), because the export needs a period. `useJournalPeriod` turns the `from` and `to` dates in the address into the toolbar's quick period (dates that match no quick period are "Kustom") and applies a quick period at once, or edited dates on Apply. Search and account sit in the toolbar's `extra` slot (`JournalHistoryFilterBar`).

## Export

`useExportJournals` downloads the list as xlsx, pdf or csv from `GET /v1/journal/export/:type` (`exportJournalHistory`). The query is the list's own filters without `page` and `limit` (`toExportQuery`), so the file matches what is on screen. The server requires both dates (one year at most, else 400) and answers 400 when the result is over 20,000 journals; its message is shown as it is. The file is a blob, so a failed download carries its JSON message inside the blob, which is read back. The file name comes from `Content-Disposition` (`journal-YYYYMMDD-YYYYMMDD.ext`). The PDF can answer 500 ("Gagal generate PDF") for a long period with many journals; a short period or a filter works.

Equity journal lines allow an explicit contribution or drawings/dividends classification. The backend restricts it to equity accounts. Unclassified lines remain unclassified in changes-in-equity reports. The classification is persisted with the journal, displayed in its detail and preserved on reversal.

`useJournalDocumentExport` downloads one journal or the account's filtered journal rows as PDF or Excel. The browser saves the file name from `Content-Disposition` and shows the server's message for a rejected blob response. The account list uses the server's running balance for each row, including when earlier rows are hidden by search.
