# budgeting

Annual budget per site, with one amount per postable profit and loss account and month. The planning page at `/budget-planning` creates a budget, revises it with a complete history, and compares its lines with posted journal detail. The report shows favorable variance (revenue: actual minus plan; expense: plan minus actual) and warns when an expense reaches 80% of plan. Budgets do not post journal entries.

- **Routes:** `/budget-planning` is the page. Legacy budget management and income statement budget URLs redirect to it.
- **API:** `GET /v1/budgets`, `GET /v1/budgets/accounts`, `GET /v1/budgets/:year`, `GET /v1/budgets/:year/evidence?account=<id>&month=<1..12>`, `POST /v1/budgets`, `PUT /v1/budgets/:year`. The evidence drawer shows the matching journal lines, their debit and credit totals, and links to journal details.
- **Access:** `JP-BUDGET` read, create, and update rights. The backend scopes every request to the authenticated site.
- **Money:** the API accepts the site's decimal precision (0–4). The backend stores amounts in fixed 1/10,000 units and rounds actuals with the site's precision. The frontend displays the precision returned by the report.
- **State:** TanStack Query owns server data; local form state owns unsaved edits. Updates use a revision number to reject stale writes.
- **i18n namespace:** `budgeting` (`id` primary, `en`).
- **Current boundary:** one annual budget per site. No department/project dimension, carry over, approval flow, or exports yet. Actuals exclude opening balances and closing journals; reversals remain in the ledger totals.
