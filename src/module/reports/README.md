# reports

PRO-158 adds `/result-reports/business-overview/receivable-aging` and
`/result-reports/business-overview/payable-aging`. Both read the selected date,
grouping and search from `/v1/reports/{receivable,payable}-aging` (a typed date is read as
`DD/MM/YYYY`, once it is complete); monetary rows,
totals, percentages and site-wide reconciliation come from the server. Their
PDF, XLSX, CSV and print actions use the matching backend routes. The report
catalog and pages use `JP-GL-AR-AGING` or `JP-GL-AP-AGING` read respectively,
and each page links to its current-day workbench.
Exports use the selected date for the complete site report, independent of the
screen's search or grouping. Excel has Ringkasan and Rincian sheets; CSV places
those sections in that order with grouped invoices and subtotals. All three
formats include the company identity, reconciliation, and payable retention.
The summary uses compact display amounts; table amounts retain the server's
precision. The reconciliation detail lists the server's control accounts,
related journal movements, adjustments and explained or unexplained difference.
The page reads three views of one server position (PRO-209): `/overview` for the
totals, aging buckets and ledger check, `/rows` for one table page of 50, and
`/invoices` when a row opens. The journals and data warnings are read with
`detail=full` when the reconciliation detail opens.

The period filter has one date, because aging is a position: a period stands for
its last day and a running period for today (`domain/agingPeriod.ts`). A change
applies at once, without an Apply button. An empty, future or unfinished date
sends no request, and the report stays on its last valid date. While another date
is calculated the old figures stay visible but dimmed. Bucket, search and page
narrow the table only; the reconciliation hides then because it covers the whole
report.

An export of 500 invoices or more is made in the background. Its notification
links to the page with `?export=<id>`, which downloads the file.

Financial reports: a catalog page and nine report pages (balance sheet, general ledger, trial balance, income statement, income statement vs budget, cash flow, equity changes, business summary, budget management). Formerly `ResultReport`.

## Routes (`src/router/routes.ts`)

| Constant                                                 | Path                                                         | Page                                                                        |
| -------------------------------------------------------- | ------------------------------------------------------------ | --------------------------------------------------------------------------- |
| `reports.main`                                           | `/result-reports`                                            | `ReportCatalogPage`                                                         |
| `reports.balanceSheet`                                   | `/result-reports/business-overview/balance-sheet`            | `BalanceSheetPage`                                                          |
| `reports.generalLedger`                                  | `.../general-ledger`                                         | `GeneralLedgerPage`                                                         |
| `reports.trialBalance`                                   | `.../trial-balance`                                          | `TrialBalancePage`                                                          |
| `reports.incomeStatement`                                | `.../income-statement`                                       | `IncomeStatementPage` (profit and loss)                                     |
| `reports.incomeStatementBudget`                          | `.../income-statement-budget`                                | `IncomeStatementBudgetPage`                                                 |
| `reports.cashFlow`                                       | `.../cash-flow`                                              | `CashFlowPage`                                                              |
| `journalEntries.main` (module `journal-entries`)         | `.../journal-entry`                                          | `JournalHistoryPage`, the real general journal; the catalog card links here |
| `reports.businessSummary`                                | `.../business-summary`                                       | `BusinessSummaryPage`                                                       |
| `reports.equityChanges`                                  | `.../equity-changes`                                         | `EquityChangesPage`                                                         |
| `reports.budgetManagement`, `budgeting.budgetManagement` | `.../budget-management`, `/setting-budget/budget-management` | `BudgetManagementPage` (same page on both paths)                            |

`legacyPaths.reportsBusinessSumary` (`.../business-sumary`, the old misspelling) redirects to `reports.businessSummary`. `index.ts` exports the eleven pages.

## Endpoints

- `REPORT_ENDPOINTS` in `infrastructure/reportEndpoints.ts`: `/v1/report/{balance,income-statement,equity-changes}` (absolute with `BASE_URL`), plus `/download` variants for income statement and equity changes (`REPORT_EXPORT_ENDPOINTS`).
- `balanceSheetApi`: `/v1/reports/balance-sheet` with `startDate`, `endDate`, and `showZero=true` so the local zero-balance switch can reveal all accounts. Comparisons use a second point-in-time request; its warnings are tagged as comparison warnings. Exports send `startDate`, `endDate`, custom comparison dates, `summary`, and `showZero` to `/export/:type`. A failed export stays failed so the older download route cannot silently produce a report without PRO-162 warnings.
- PRO-164. Optional `breakdown=month|year` returns individual `periods` for up to 12 calendar months or 5 calendar years. Commercial summary shows periods as columns. Nonprofit, matrix and account views retain their component columns in period blocks. Exports follow the selected breakdown.
- PRO-164. `/v1/reports/equity-change` returns the equity summary, commercial matrix or nonprofit fund split, account movements and reconciliation differences. The matching `/export/{pdf,xlsx,csv}` endpoint uses the selected view, dates, language and comparison range. Opening equity includes previous unclosed results. Closing entries transfer results to equity accounts without creating new income. The result link opens the income statement for the same dates.
- PRO-163. The server reads the site profile for both the report and its exports. For nonprofit sites, `funds` contains income, expenses and surplus/deficit. Single periods show both funds and the total when restricted balances or activity exist. Otherwise only Total is shown, as required by the PRO-163 Space guide. Comparisons default to total and offer a fund selector when restricted balances or activity exist. Account 4-20012 is reserve income, 3-10001 is reserve equity, and other restricted postings use the journal line flag `isRestricted`. Unmarked historical interest and tax lines remain unrestricted.
- `profitLossApi` (the income statement page): `GET /v1/reports/profit-loss` and `/export/:type` (pdf, xlsx, csv). Needs `startDate` and `endDate` (one year at most); optional `compareStartDate` and `compareEndDate` request the comparison period. `lang` (`id` or `en`) is sent with it and with every export; `limit` is 500 at most, so the statement is one request (`getReport` still reads further pages if there are any). The response includes the paged legacy `rows` and `summary`, plus `statement.current` and optional `statement.compare` with section accounts, totals, journal counts and module counts. Exports also accept `mode` (`rinci` or `ringkas`) and `hideZero`. A failed request throws `ProfitLossRequestError` with the status: 400 is a refusal and shows as a calm warning, 403 means the role lacks the menu. The old `/v1/report/income-statement` (`businessOverviewApi`, `IncomeStatementTable`, `useIncomeStatementReport`) now serves only `IncomeStatementBudgetPage`.
- `trialBalanceApi`: `GET /v1/reports/trial-balance` accepts `startDate`, `endDate`, optional `allAccounts`, `page` and `limit` (100 at most); it must not send `lang`. `getReport` reads every account page and takes totals, balancing, profit, and the three-pair `statement` from page one. The legacy account rows retain their five groups (`opening`, `movement`, `closing`, `profitLoss`, `balanceSheet`). Exports accept `mode` and `hideZero`, and include the company name. The server response includes `precision` and `negativeFormat`. Errors are `ReportRequestError` (`infrastructure/reportRequest.ts`, shared with profit and loss): 400 a refusal, 403 no right.
- `generalLedgerApi`: `/v1/general-ledger`, `/v1/general-ledger/export/:type`. The ledger endpoint pages the accounts (`page`, `limit`: 20 by default, 100 at most; `pagination.totalAccounts` and `totalPages` come back) and accepts nothing else (no search or filter). `periodDebitTotal` and `periodCreditTotal` cover the whole ledger, while the per-account `periodDebit` and `periodCredit` of a parent account (`isHead`) already include its sub accounts, so never add the accounts up. Heavy periods can answer 504; keep the page size small.

## Layers

- `domain/`: report types (`balanceSheet`, `balanceSheetReport`, `generalLedger`, `JournalEntry`, `IncomeStatement`, `EquityChange`), `reportFormat` (money and date display, period presets) and `journalEntryTotals`, with tests.
- `infrastructure/`: `balanceSheetApi` + `balanceSheetMapper`, `generalLedgerApi` + `generalLedgerMapper`, `businessOverviewApi` (the five report fetches), `exportReport` (download and save a file), `reportEndpoints`, `reportValue` (`safeNumber`, `safeString`, `asRecord`, `asArray`).
- `presentation/`: pages, components grouped per report (`shared`, `balance-sheet`, `general-ledger`, `catalog`, ...), hooks (`useBalanceSheet`, `useGeneralLedger`, one `use*Report` per business-overview report, `usePeriodOptions`). The catalog data (`catalog/reportCatalogData.ts`) lives here because it holds icon components.

## Domain rules

- `safeNumber` reads numbers and numeric strings (`parseFloat`); anything else is 0.
- Balance sheet: a section or grand total from the server is used whenever the field is present, including `0`; missing totals are calculated from the available items. A flat liabilities list is split by category name: names containing "panjang" are long-term, the rest current. The sheet is balanced when assets and liabilities plus equity or net assets differ by less than 0.01. PRO-162 `entityMode` and `title` select the commercial or nonprofit presentation. The two nonprofit `equity` rows are shown as unrestricted and restricted net assets. Dated `warnings` show account, balance, status, and current or comparison period in the screen and print view. Financial reclassification and subtotals remain server-owned.
- Journal entry totals (`calcJournalEntryTotals`, also used for the PDF export) round each line half up to the cent and add whole cents with `@/lib/money`.
- Period presets (`getPresetDateRange`): this month, last month, this quarter, this year, custom (defaults to this month).

## Trial balance screen

`TrialBalancePage` reads all paged account rows and uses the endpoint's `statement` payload for the report shown on screen. Its table has Kode/Akun plus three debit-credit pairs (Saldo awal, Mutasi periode, Saldo akhir). Rinci shows category bands, account rows with journal-line counts, and server subtotals; Ringkas shows one server subtotal per category. “Sembunyikan saldo nol” starts on and reloads with `allAccounts=true` when turned off. The search filters visible rows client-side, while totals remain the API's totals. Clicking an account opens its ledger. The summary cards show opening, movement and closing debit/credit totals plus the three balance differences. The page passes the selected mode and zero-balance option to export. `negativeFormat` and `precision` from report settings control signed amount formatting. If the server omits `statement`, the page falls back to the legacy five-group table.

## Report screens

- Shared building blocks in `presentation/components/shared/`: `ReportToolbar` (quick periods, one date-range picker, print, refresh, optional export, an Apply button that shows only while the dates differ from `appliedPeriod`, and an `extra` slot for search or other filters; the balance sheet and general ledger filter bars are thin wrappers around it, and the general journal in `journal-entries` uses it too through `@/module/reports`, which also exports `ReportPageHeader` and `ReportSearchInput`), `ReportKpiStrip` (a status line plus one card per figure, each with an optional picture, a layout of its own through `content`, and an optional wide footer card), `ReportStatus` (a dot and a line of text instead of a badge), `ReportSummaryCard` (the one anatomy of a summary card: name and caption, lines with a figure and a bar each, a rule, a closing line; the trial balance uses it through `ReportKpiStrip`'s `content`), `ReportBackButton` (header action back to the report center; the balance sheet, general ledger and `ReportPageHeader` pages use it), `ReportUnavailable` (what a report shows when its data cannot be loaded) and `ReportShared.module.css`.
- The catalog (`ReportCatalogPage`) groups reports into three sections (financial statements, ledgers and journals, budget and analysis) in the order shown by the UI reference. `ReportItem.status` is `ready` for a report that reads real data and `soon` otherwise; `soon` cards carry a "Segera hadir" label. Flip the status when a report gets its data.
- The balance sheet reads top to bottom: one bordered summary panel with four columns for assets, liabilities, equity, and the accounting equation; a three-ratio panel (current ratio, debt ratio, current-assets share); then a single statement card. Its period is an as-of date, with optional comparison against the prior period, the same date last year, or a selected date. Unmapped-account and bank-overdraft callouts use the report response. The statement supports account search, hide-zero, detailed/summary modes, comparison columns, grouped subtotals, account-ledger links, and profit-breakdown details for current and retained earnings. Search forces detailed mode. Exports carry comparison, display mode and hide-zero settings; print hides screen controls. Totals and subtotals come from the server, while account/category view rows use integer minor units when amounts must be grouped.

## General ledger screen

The page follows PRO-134 and the supplied reference: a back link, compact title and print/export actions, period select with two dates, a four-cell summary, then one categorized ledger table. The endpoint still pages accounts; generalLedgerApi reads 50 per request and joins every page. It preserves the server's period debit/credit totals, including when the table hides accounts without transactions or filters a search.

Accounts are grouped by the category returned by the server, retaining their order. Each account shows a link to its detail with the selected range, its normal side, opening balance, journal rows with running balances, and closing balance. Search by account shows the whole block; search by journal number, description, reference, or memo shows matching journal rows and labels the unchanged closing balance as covering all the account's journals. Accounts can be collapsed individually or together while keeping closing balances visible. The screen pages each account's journal rows 25 at a time; printing expands them all. Debit/credit zero is a dash, balance zero is formatted, and negative balances use parentheses.

The default switch hides accounts with no period transactions. PDF, XLSX and CSV use the backend export routes with accountIds restricted to accounts with transactions when the switch is on; search and collapse do not affect export. The three formats include the company, report title and period, category bands, account opening and closing balances, transaction rows, and the report footnote. All file names use buku-besar-<from>\_<to>.<ext>.

## State

TanStack Query. Keys: `balance-sheet-report`, `general-ledger`, `balance_sheet_report`, `income_statement_report`, `trial-balance`, `equity-change`, . Filters are local component state; nothing is persisted.

## i18n

Namespace `reports` (`id` and `en`), composed from `reportsCommon`, `reportsCatalog`, `reportsBalanceSheet`, `reportsLedger` and `reportsStatements`, with a key-parity test in `src/i18n/locales/reports.test.ts`. Period preset values ('All Period', 'Today', ...) are logic keys and stay literal; `usePeriodOptions` translates only their labels.

## Known gaps

- Cash flow, business summary, income statement budget and budget management are placeholder pages: their tables show fixed sample numbers and sample dates (`19 Sept 2021`, `Budget Testing 1`), and `BusinessSummaryTable` and `CashFlowTable` call `useJournalAccounts()` without using the result (kept to preserve the request). The "Business Sumary Report" title keeps its typo because it is visible text.
- English-only legacy text (cash flow and summary rows, journal and budget tables) has the same English value in `id` and `en`; real Indonesian copy is a product decision.
- `GeneralLedgerPage` (report, `/v1/general-ledger`) and `account-ledger` (per account, M3) show overlapping data from different endpoints.
- No component tests; pages need a session and a live API.
- Profit and loss: the page uses the statement response for a four-card summary, margin indicators, period and comparison filters, and a sectioned statement table. Comparison can use the previous period, the same period last year, or custom dates. Detailed/summary view, zero-balance visibility and account search filter the table; export sends the selected view and zero-balance setting. Account labels link to the account ledger. Older API responses still use `assignRoles` and `visibleLines` as a fallback. Negative balances display in parentheses.
- Rights: the page needs read on menu `JP-GL-PL` (`useProfitLoss`, `PROFIT_LOSS_MENU_ID`), and the catalog hides the card without it, but never before the rights are known. A 403 shows a message to ask an admin to set it in Settings > Roles, not the server's text. After a deploy a role may still lack the menu until the server syncs its menus.

Equity owner movements use the journal line `equityMovement` classification (`capital_contribution` or `owner_distribution`). Account names, description keywords and debit/credit direction never establish that classification. Untagged non-internal equity movements are shown separately as unclassified, with a warning and source journal lines. Historical journals are not backfilled. Reversals preserve the classification and reverse the amounts. Every period and export includes source lines for direct equity activity.

PDF financial reports use the shared backend report theme and the current Company Profile logo, name and formatted address. PDF download and server print paths resolve identity for each export. No report hardcodes a logo or substitutes the site name when the profile name is filled. XLSX and CSV formatting is unchanged by the PDF theme.

Every PDF page repeats the complete Company Profile letterhead, report title and period, including landscape reports and invoice appendices. The print engine reserves the header area and repeats the table headings and numbered footer; financial rows and amounts are preserved.
