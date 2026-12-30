# dashboard

Home screen after login: cash, receivables, payables, this month's profit and waiting work at a glance, read only.

- **Route:** `routes.dashboard` (`/dashboard`, `DashboardPage`), rendered inside `AppShellLayout` with footer.
- **Public API (`index.ts`):** `DashboardPage` and `usePendingChangesCount`. The header (`src/components/HeaderNav`) deep-imports the hook from `presentation/hooks/useDashboardQueries` instead of the index: importing the index from a shared component would close an import cycle through the page (page, `AppShellLayout`, `HeaderNav`). The import stays in the lint baseline as a shared-component-to-feature dependency.
- **Endpoints** (`infrastructure/dashboardApi.ts`, `DASHBOARD_ENDPOINTS`, all `GET`): `/v1/reports/balance-sheet`, `/v1/sales` (the latest 20 for the recent list; every page of the current month for monthly sales), `/v1/pending-changes/count` (header only), `/v1/accounting-periods`, `/v1/contacts` (limit 1, only for the total).
- **Balances** (`infrastructure/balancesApi.ts`, all `GET`): `/v1/sales/receivables/workbench` with `/customers` and `/invoices`, `/v1/sales/receivables/summary` (one call per chart month), `/v1/sales/status-counts`, `/v1/purchase-bills/payables/by-supplier`. Profit comes from `profitLossApi` of `reports`, work counts from `useApprovalBadgeCounts` of `approval-badges`.

## Layers

- `domain/`: `dashboardTypes.ts`; `dashboardMetrics.ts` (monthly sales, month labels, cash and bank accounts, financial health); `dashboardTotals.ts` (trend, aging and composition totals used by widgets); `partyBalances.ts` (receivable and payable balances), `workItems.ts` (work per module), `monthRange.ts`; `dashboardMoney.ts` (cent rounding and sums on `@/lib/money`).
- `infrastructure/`: `dashboardDto.ts` (raw API shapes), `dashboardMapper.ts` (every number parse and the cent rounding), `dashboardApi.ts` (calls).
- `presentation/`: `pages/DashboardPage.tsx` (composition), `components/` (one file per widget, `dashboard.module.css` shared, `dashboardFormat.ts` display formatters), `hooks/useDashboardQueries.ts` and `hooks/useBalanceQueries.ts` (rights, balances, profit; kept apart because the app header imports the first file).

## Domain rules

- Amounts are rounded half up to the cent in the mapper and summed in integer cents (`sumAmounts`, `subtractAmounts`), so decimal data never shows float artefacts; whole-rupiah data is unchanged (characterization tests). Non-number amounts become 0.
- Open invoice: remaining amount above 0 and status not `DRAFT` or `VOID`. Overdue: open with a due date before today. Aging buckets: not due, 1-30, 31-60, over 60 days late.
- Cash is the sum of current-asset lines with category `KB`. The balance sheet is balanced when assets equal liabilities plus equity to the cent (always balanced while there is no data).
- Ratios (collection rate, equity, liability and cash share, donut shares) are presentation-only percentages and are not rounded to money.

## State

Server data only, TanStack Query (`dashboardKeys`, stale time 60 s). The refresh button invalidates `dashboardKeys.all`. Errors from `apiClient` reach the query hooks; a failed widget shows its empty state, not a spinner.

## i18n

Namespace `dashboard` (`id` and `en`); `src/i18n/locales/dashboard.test.ts` checks identical keys, placeholders and no empty values. Month labels come from `getMonthlyTrend(..., lang)`.

## Known gaps

- `SpatialFinancialCanvas`, `ActionBanner` and `SectionHeader` are not used by the page (`spatialMode` is fixed to `false`). They are kept, split under 400 lines, until a product decision to ship or delete them.
- Currency and date formats use fixed `id-ID` number formatting (dates follow the language).
- A sum beyond about 90 trillion rupiah would exceed safe integer cents and throw.

## Financial figures (2026-10-31)

- **Net working capital** is current assets minus current liabilities. Current liabilities are all balance sheet liabilities except long-term ones (category `KJP`, or a name containing "panjang"); without line detail the total liabilities are used.
- **Monthly sales** (the revenue tile) sums net sales, the invoice subtotal minus the discount, before VAT and before withholding. The invoice total is only the fallback when the API sends no subtotal.

## Dashboard presentation (2026-11-02)

- Rows: key figures; billing and collection beside the work list; customers to collect from beside aging; vendor payables beside this month's profit; cash accounts beside the financial position.
- **Receivables and payables cover every open document** and equal the Piutang Usaha and Hutang Usaha pages (payables include unpaid expenses). `/v1/sales/overview` is not used: on 2026-12-30 it counted only part of the open invoices on staging.
- **Monthly sales** reads every invoice of the month. The chart groups invoices and what has been paid on them by invoice month; it is not a cash receipt date report.
- **Work list** sums the sidebar's own badge counts per module, so both always agree. Draft invoices are an extra row that no badge counts.
- **A bar is always the whole and its segments the parts.** Shares per row are written out ("71% dari total"); no row gets a bar on a grey track, users read that as progress.
- **Colors carry one meaning** (`components/dashboardTones.ts`): blue plain amounts, green money in or an improvement, yellow slightly late, orange due soon, late or an obligation, red overdue or taking away from profit. Do not add a color without a meaning.
- **Vendor payables** are split into overdue, due within seven days and the rest (later or without a due date); the three parts add up to the total. Parts below 2% are drawn wider in the bar, the figures stay exact.
- A payables response without the bill list keeps the overdue amount from the aging totals and shows no due-in-seven-days figure. The sales work row opens the first list with work: invoices, quotations, orders, then returns.
- **Net profit** covers the month so far and is compared with the same days of the previous month (`getMonthToDate`).
- **Rights**: figures of a report the role may not read (`JP-SALES`, `JP-SALES-RPT`, `JP-PURCH-RPT`, `JP-GL-PL`) are left out and never requested; the other card of the row takes the full width.
- Funding shares appear only for a balanced sheet with positive assets and nonnegative liabilities/equity. Negative equity stays visible numerically; missing balance data never claims balanced books.
- Failed queries show unavailable states rather than zero balances. Charts support keyboard/touch tooltips; decorative tilt and entrance animations are removed.

- The invoice drawer lists this month's invoices, or one customer's open invoices (the 100 oldest due first, with the total stated). It searches by customer or invoice number, 10 rows per page.
- From the `lg` breakpoint every paired row uses the same 8:4 columns; below it the cards stack. The chart axis is rounded up to even steps (`dashboardAxis.ts`), and invoice rows show a translated payment state (`invoiceState.ts`).
- Cash accounts show four rows per page and link to their ledgers. The balance card breaks down working capital.
