# Migration Status

One row per target module (see `docs/superpowers/specs/2026-10-29-codebase-restructure-design.md`, sections 4.3 and 4.4). A feature is done only when every column is `done`. Values: `todo`, `wip`, `done`, `n/a`.

Columns: **Structure** (layout and layers), **Names** (English, kebab-case paths), **i18n** (all strings in `id` and `en`), **Docs** (module README), **Tests** (domain and behavior tests), **Release**.

## Release plan (revised 2026-10-29)

Priority changed: the ledger (`GeneralJournal`) goes before the remaining small modules, and R1 ships what is already done.

| Release | Content |
|---|---|
| **R1** | Milestone 0 plus the ten finished Milestone 1 modules (`costs`, `production`, `fulfillment`, `budgeting`, `landing`, `profile`, `pending-changes`, `purchases`, `assets`, `products`) |
| **R2** | Milestone 3: the seven ledger modules split out of `GeneralJournal` |
| **R3** | `sales`, `dashboard`, `contacts` (rest of Milestone 1) and Milestone 2 (`bank-cash`, `petty-cash`, `reports`) |
| **R4** | Milestone 4: platform and final audit |

## Milestone 0: Foundation (release with R1)

| Item | Status |
|---|---|
| Baseline recorded | done |
| Repo hygiene, tests green, lint usable | done |
| Ratchet and guardrail rules | done |
| Single HTTP client, money helper | done |
| CI, branch policy as code, docs skeleton | done |

## Milestone 1: Small and isolated (R1)

| Module (current to target) | Structure | Names | i18n | Docs | Tests | Release |
|---|---|---|---|---|---|---|
| `Contact` + `Kontak` to `contacts` | done | done | done | done | done | R3 |
| `products` | done | done | done | done | done | R1 |
| `Sale` to `sales` | done | done | done | done | done | R3 |
| `Pembelian` to `purchases` | done | done | done | done | done | R1 |
| `Asset` to `assets` | done | done | done | done | done | R1 |
| `PendingChanges` to `pending-changes` | done | done | done | done | done | R1 |
| `Profile` to `profile` | done | done | done | done | done | R1 |
| `LandingPage` to `landing` | done | done | done | done | done | R1 |
| `Dashboard` to `dashboard` | done | done | done | done | done | R3 |
| `SettingBudget` + `BudgetPlanning` to `budgeting` | done | done | done | done | done | R1 |
| `Cost` to `costs` | done | done | done | done | done | R1 |
| `Production` to `production` | done | done | done | done | done | R1 |
| `Fulfillment` to `fulfillment` | done | done | done | done | done | R1 |

## Milestone 2: Cash and reporting (R3)

| Module | Structure | Names | i18n | Docs | Tests | Release |
|---|---|---|---|---|---|---|
| `BankCash` to `bank-cash` | done | done | done | done | done | R3 |
| `BankCash/PettyCash` to `petty-cash` | done | done | done | done | done | R3 |
| `ResultReport` to `reports` | done | done | done | done | done | R3 |

## Milestone 3: Core ledger (R2), split of `GeneralJournal`

| Module | Structure | Names | i18n | Docs | Tests | Release |
|---|---|---|---|---|---|---|
| `chart-of-accounts` | done | done | done | done | done | R2 |
| `journal-entries` | done | done | done | done | done | R2 |
| `account-ledger` | done | done | done | done | done | R2 |
| `bank-statements` | done | done | done | done | done | R2 |
| `reconciliation` | done | done | done | done | done | R2 |
| `beginning-balances` | done | done | done | done | done | R2 |
| `period-closing` | done | done | done | done | done | R2 |

## Milestone 4: Platform (R4, final)

| Module | Structure | Names | i18n | Docs | Tests | Release |
|---|---|---|---|---|---|---|
| `SettingMenu` to `settings` | done | done | done | done | done | R4 |
| `SettingMenu/UserManagement` to `user-management` | done | done | done | done | done | R4 |
| `Authentication` to `authentication` | done | done | done | done | done | R4 |
| Final audit, ratchets set to `error` repo-wide | done | n/a | n/a | done | n/a | R4 |

The audit is [AUDIT.md](AUDIT.md). The ESLint ratchet baseline (`eslint-baseline.json`) is now empty: every rule that was counted has been cleared, and `yarn lint` fails on any new violation.

## Release update (2026-11-03)

Follow-up polish for account setup, contacts, journal entries, petty cash, and the shared module header was merged to `develop-frontend` in PR #78 and promoted to `staging` in PR #79. The migration statuses above remain unchanged. The staging image build and push completed, but the server deployment could not connect over SSH on port 22; the running staging application was not updated, so the staging smoke test is still pending.

## Release update (2026-11-26)

PRO-120 purchase status display alignment was merged to `develop-frontend` in PR #269 and promoted to `staging` in PR #270. The staging image build, push, and server deployment completed successfully. The migration statuses above remain unchanged. The staging smoke test is pending before production promotion.

## Release update (2026-11-28)

Sales overview and receivables were merged to `develop-frontend` in PR #309. The related backend API was merged to `main-backend` in `jurnal-be` PR #1. Staging deployment and smoke testing are pending before frontend production promotion. The `sales` module migration status above remains unchanged.

The next PRO-120 purchase summary slice covers the purchasing dashboard, the payables by vendor report, and summary cards on the request, order, receipt, vendor bill, and payment request lists. Its API values come from the purchase dashboard, payables report, and list responses. The purchase module structure and migration statuses above remain unchanged. The owner authorized direct production promotion while the product is not yet live; record any skipped staging smoke test in the release PR.

The next PRO-120 Pesan Ulang slice adds the completed PO/SPK picker, preview, approval submission and decisions, source links, and a denser Ringkasan Pembelian layout. The purchase module structure and migration statuses above remain unchanged. The Demo Site currently has zero completed orders, so the live source form could not be smoke tested there; typecheck, lint, unit tests, build, and the empty picker were checked locally. The owner previously authorized production promotion while the product is not yet live and asked to proceed directly without staging smoke.

### Release update (2026-11-27)

The PRO-120 PO/SPK invoice price-change slice adds a server-backed bill preview, price-change requests for unbilled quantities, and stage-aware approval/rejection from the order detail and approval queue. The Accounting / All Features Postman request definitions were checked on 2026-11-27; live API requests were not executed. Typecheck, lint, all 3,576 unit tests, and production build passed locally. The owner authorized direct production promotion while the product is not yet live; staging smoke is skipped and must be stated in the production PR. Verify the actual deployment logs before calling the running production app updated.

### PRO-120 DP cancellation implementation (2026-11-27)

The PO/SPK detail now supports cancelling a request-only DP when it has no bill history or payment, with a required reason, and hides the generic payment-request cancellation path for DP. The implementation follows the live Accounting / All Features contract for `POST /v1/purchase-orders/{poId}/advances/{dpRequestId}/cancel`. The live API returned the expected required-reason validation for a whitespace-only reason and invalid fixture IDs; no purchase data was mutated because the available DP examples were not safe test fixtures. Backend rejection of DP cancellation through the separate generic endpoint is still unverified. Local typecheck, lint, formatting checks, all 3,588 unit tests, and the production build pass. The owner has authorized skipping staging smoke while the product is not public; verify production deploy logs before stating the running app was updated.

### PRO-120 purchase QA and payment detail alignment (2026-11-27)

The purchase QA revisions and payment detail parity changes were merged to `develop-frontend` in PR #295 (`d38594d`) and promoted to `staging` in PR #296 (`c80d292`). CI passed on both PRs. Staging build, image push, and SSH deployment succeeded in workflow run [#46023196981](https://github.com/Indoland-Manajemen-Properti-Terpadu/jurnal-fe/actions/runs/46023196981). Manual staging smoke was skipped under the owner's authorization while the application is not public; local visual comparison confirmed the paid Payment Request detail and active Pembayaran navigation against the Vercel prototype for the Finance role.

This slice includes the PR DP proforma workflow and cancellation gate, tax-invoice upload on bill edit, PO/SPK price-change approval mapping, approval-gated payment amounts, receipt term labels and recognition display, retention `NONE` handling, payment detail visual alignment, and related purchase summary/status corrections. The `purchases` migration row above remains unchanged. Production promotion is pending; report production as updated only after its deployment job succeeds.

Open BE/Product/QA decisions remain in the original PRO-120 threads: site/Tax account mappings (#10292), mixed FPPBJ term rules (#10287), separating physical goods receipt from billing schedules (#10288), the warranty versus retention-maintenance rule, email-send default behavior (#10289), and a safe fixture for success-path DP cancellation. These do not block the frontend promotion.

### PRO-120 PO/SPK resend behavior (2026-11-28)

The existing-order "Kirim ulang" action now sends the PDF email directly to the saved vendor address, matching the prototype; draft orders retain both manual marking and email options. This addresses the QA follow-up in comment #10314 under #10289. The focused order-action test, all 86 purchase test files (535 tests), typecheck, lint, changed-file formatting, and production build passed locally. One full local test run reported 8 failures across 2 files; the period-closing list test passed when rerun alone, so promotion remains gated on the branch CI results. Manual staging smoke is skipped under the owner's earlier pre-launch instruction; deployment status must be verified from workflow logs before reporting production as updated.

### Financial reports and local FE–BE changes (2026-11-28)

The local work for the balance sheet, profit and loss, trial balance, general ledger, cash flow, equity changes, account ledger, settings, and contacts is being promoted together. The backend changes were merged in `jurnal-be` PR #2. The frontend work branch is `codex/financial-reports-20261128`. The `reports`, `account-ledger`, `settings`, and `contacts` migration rows above remain unchanged. Sales and receivables changes already released in v0.16.0 are excluded from this batch. The owner requested production promotion of all remaining local FE–BE work. Staging smoke is unavailable because the staging Compose service is absent; record this exception in the production PR and verify the running production deploy before reporting completion.

### PRO-120 bidding and vendor-bill form clarity (2026-11-30)

The selected-vendor card no longer repeats the payment term, and the DP amount appears only once in the payment schedule. Vendor invoice and tax invoice upload requirements now show verification-stage guidance; invoice number is marked required, and invoice total hints now match manual, order, and receipt bill behavior. Added component regression coverage and linked dropzone guidance for assistive technology. The initial local full-suite run passed 497 test files / 3,651 tests on Node 22. After reviewer follow-up, the 5 focused component suites (13 tests), typecheck, lint, formatting, and production build passed. A new full-suite run under the installed Node 25 failed in other page tests, including a Beginning Balance navigation assertion and React Router `AbortSignal` realm errors; CI on the repo's Node 20 is the release gate. Promotion is pending PR checks; staging smoke is skipped under the owner's pre-launch authorization and must be recorded in the production PR. Verify actual deploy logs before reporting production as updated.

### PRO-120 purchasing workflow follow-up (2026-11-30)

This follow-up removes the invoice-total comparison for receipt bills, sends the payment-request transaction date from the submission flow, adds retention options for single-billing terms, requires a delivery-note number on goods receipts, and opens approved procurement without PO/SPK from the Pesanan baru picker using `GET /v1/purchase-requests?hasPO=false`. The Demo Site GET returned 26 requests but no request currently ready for an order; populated picker behavior is covered by local fixtures. The complete Vitest suite passed 3,657 tests when run serially; focused purchase tests, typecheck, lint, formatting, and build passed locally. Browser smoke was blocked because login to the local app was denied. Staging smoke is skipped under the owner's pre-launch authorization; CI and production deploy logs remain the promotion gates.
### Ringkasan Pembelian visual alignment (2026-12-01)

The purchasing overview layout was aligned with the product reference, including the dashboard margins and grid, Perlu tindakan card, full-width tabs, 10-item pagination, row spacing, and retention row action. The change was merged to `develop-frontend` in PR #340 and is being promoted to `staging` in PR #341. The `purchases` module migration statuses remain unchanged. Staging smoke is skipped under the owner's pre-launch authorization; verify production deployment logs before reporting the running app as updated.
### Petty Cash fund overview null handling (2026-12-01)

The fund overview now tolerates missing amount values and available-cash ratio from the service, displays an unavailable marker, and omits the ratio indicator when unavailable. A regression test covers the null response. The fix was merged to `develop-frontend` in PR #339; promotion to staging and production is pending. Staging smoke is skipped under the owner's pre-launch authorization; confirm deployment from the SSH and release workflow logs.

### Remaining local FE–BE workflows (2026-12-01)

The owner requested production promotion of all remaining local frontend and backend changes. This batch includes the Costs expense workflow and approval settings, purchasing payment-request improvements, sales order and quote send flows, and related API changes. The report-export layout changes are already released and were not reintroduced as new work. Backend PR #4 deployed successfully in workflow [#46578328840](https://github.com/Indoland-Manajemen-Properti-Terpadu/jurnal-be/actions/runs/46578328840); frontend PR #352 deployed successfully in workflow [#46579968569](https://github.com/Indoland-Manajemen-Properti-Terpadu/jurnal-fe/actions/runs/46579968569), creating release `v0.18.0`. After reloading production `/finance/cost`, the expense dashboard, list, and “Ajukan biaya” action were visible. Staging smoke was skipped under the owner's prior authorization; the staging deployment previously reported that the `frontend-staging` Compose service was unavailable.

### PRO-120 purchase flow and payment requests (2026-12-01)

The purchase timeline now follows the ordered `data.flow` returned by the purchase dashboard, including procurement and completion states. Payment requests use eligible vendor options and support selecting invoices across vendors, with destination bank details, attachments, and notes in the submission flow. Frontend PR #356 was merged to `develop-frontend` and promoted to `staging` in PR #358. CI passed on both PRs; the staging build, image push, and SSH deployment succeeded in workflow [#46628967161](https://github.com/Indoland-Manajemen-Properti-Terpadu/jurnal-fe/actions/runs/46628967161). Manual staging smoke is skipped under the owner's pre-launch authorization. Verify production deployment logs before reporting production as updated. The `purchases` migration row remains unchanged.

### Expense payment-request history and details (2026-12-02)

The Costs list now separates expense status from payment-request history and shows the count of requests with a rejection. Expense and Payment Request details surface their related invoices and payment records. This change was merged to `develop-frontend` in PR #377. It does not change expense status rules, accounting values, API write behavior, or the `costs` migration status.

### PRO-146 petty-cash approval and PRO-143 retention units (2026-12-03)

The combined branch was merged to `develop-frontend` in PR #381 and promoted to `staging` in PR #382. CI passed for both PRs; the staging image build, push, and SSH deployment succeeded in workflow [#47075589407](https://github.com/Indoland-Manajemen-Properti-Terpadu/jurnal-fe/actions/runs/47075589407). The `petty-cash`, `purchases`, and `settings` migration rows above remain unchanged.

QA passed with notes. For PRO-146, domain retests covered document-specific permissions, `canDecide`, status, stale counts, and SoD; live role UI actions were not verified. For PRO-143, the prototype still shows months only, so the new units had no visual comparison. Manual staging smoke was skipped under the owner's pre-launch authorization recorded in earlier release entries.

### PRO-143 Payment Term form follow-up (2026-12-03)

The Payment Term form now shows retention duration and unit on one row with a single visible label. Duration must be a positive whole number, and Save remains disabled until all applicable required fields pass validation. This is client-side validation; API payloads and server-derived eligibility and release dates are unchanged. Focused tests cover zero/invalid duration and the Save button's disabled/enabled state. Visual role testing remains unavailable because the local session reaches login and the prototype still shows months only.

### PRO-120 invoice and payment follow-up (2026-12-04)

Frontend PR #392 is merged to `develop-frontend` as `52c1d00f`. It adds the retention-release invoice display, authenticated PDF downloads for purchase documents, PO/SPK price-change details and history, advance cancellation controls, payment-stage labels, PV payment-method submission, and related return-journal links. The `purchases` migration row above remains unchanged; this release does not add a schema migration.

PR #392 verification passed in CI, including purchase tests, typecheck, lint, and build. PR #394 promoted the changes to `staging` as `cd4fa366` on 2026-12-04. Workflow [#47289188748](https://github.com/Indoland-Manajemen-Properti-Terpadu/jurnal-fe/actions/runs/47289188748) passed the deploy guard, image build/push, and SSH deploy. Manual staging smoke and soak remain pending. Manual QA still needs to retest PO/PV PDFs and verify the retention-release BAST date against the live response. Goods payment-stage schedules remain server-provided; #10400 has no PO schedule contract yet.

### PRO-146 new-fund opening rules (2026-12-04)

The new-fund form explains both opening modes from comment #10405: a selected `fundingBankAccountId` transfers the ceiling by debiting petty cash and crediting bank, with a zero starting balance required on the petty-cash account; omitting it uses an existing account balance equal to the ceiling and creates no journal. This is an Indonesian and English copy change only; the API, accounting behavior, and `petty-cash` migration row above remain unchanged. The implementation was merged to `develop-frontend` in PR #398.
### PRO-120 follow-up comments #10410 and #10412 (2026-12-07)

The follow-up covering BAPP invoice handling, payables reporting, and FPPBJ rejection/resubmission was merged to `develop-frontend` in PR #402 (`099bd1a9`) and promoted to `staging` in PR #403 (`9265a751`). PR #403 passed CI (8/8 checks). Staging workflow [#47741734999](https://github.com/Indoland-Manajemen-Properti-Terpadu/jurnal-fe/actions/runs/47741734999) completed the deploy guard and image build/push, but raw SSH logs show `no such service: frontend-staging` for both `docker compose pull` and `docker compose up`; the success echo did not confirm a server update, so the staging container was not proven deployed.

### Release update (2026-12-09)

The purchasing UI/UX follow-up was merged to `develop-frontend` in PR #447 and promoted to `staging` in PR #448. Typecheck, lint and format, all three unit test shards, and production build passed on both PRs. Staging workflow [#48245706641](https://github.com/Indoland-Manajemen-Properti-Terpadu/jurnal-fe/actions/runs/48245706641) built and pushed the image, but raw SSH logs again show `no such service: frontend-staging` for `docker compose pull` and `docker compose up`; the staging application was not proven updated, and manual staging smoke is pending. Production promotion is being handled in PR #449.

Manual staging soak and smoke testing, including live BAPP actions, payables report, and FPPBJ resubmission, were not completed before promotion. The repository does not specify a frontend staging URL, and the previously tried `dev-jurnal.proapps.id` host did not resolve. The owner requested promotion through `main-frontend` on 2026-12-07. Production UI behavior for this follow-up remains to be verified after deployment; the migration status rows above remain unchanged.

### Budget planning reference revamp (2026-12-07)

The `budgeting` module now follows the approved planning reference: annual and monthly entry, configurable approval stages, Super Admin approval, account detail, period comparison, revision history, and variance presentation. The frontend hotfix is being promoted in PR #413. The matching backend approval and planning API changes were merged in backend PR #7; its production deploy workflow #47750013008 succeeded. The migration row for `budgeting` remains complete, and this change adds no frontend schema migration. Focused frontend regression tests passed (58/58), along with typecheck, format, and lint. Production UI verification remains pending until the frontend deploy completes.

### PRO-120 PO/SPK DP cancellation (2026-12-07)

Order detail supports cancelling a `BILL`-mode DP with `POST /v1/purchase-orders/{orderId}/advance/cancel` and permission `JP-PURCH-DP-CAN` when no related advance invoice is active. A `VOID` invoice does not block cancellation; an active invoice must be voided first. The PO/SPK total remains unchanged and the DP portion moves to settlement or the payment terms. The existing `REQUEST`-mode cancellation endpoint remains unchanged. This adds no schema migration; the `purchases` migration row above remains unchanged. The implementation was merged to `develop-frontend` in PR #422. Local focused tests (43/43), typecheck, lint, build, and all PR CI checks passed; local order-detail behavior was visually checked with a demo PO. The current production baseline was synchronized back into develop through PR #423 before staging promotion to retain existing budgeting and the requested sidebar order.

### PRO-120 Payment Request funding and DP cancellation handoff (2026-12-08)

This follow-up applies the BE handoff for Payment Request funding and DP cancellation. The PR form shows its payment schedule and funding account, account balance and shortage, and supports transfer-journal links; approval submission is blocked when funding is missing, insufficient, pending, or unavailable. Payment Vouchers inherit the PR's account and schedule, and new payment payloads no longer include an admin fee. PO/SPK advance cancellation requests go through approval and remain unavailable while an active DP invoice exists. No schema migration is required; the `purchases` migration row above remains unchanged.

Local verification passed: lint, typecheck, formatting, production build, and all 536 test files / 3,847 tests. A browser smoke of the local frontend against the production Demo Site API confirmed the PR list schedule column, the request form with an eligible bill, and the funding balance / shortage notice. The manual journal selector returned no active transfers for the selected account, so its populated-selection path was not live-tested. No production request, approval, voucher, payment, or cancellation was created or changed; the available DP example was not a safe success-path fixture. Staging manual smoke remains skipped under the existing pre-launch authorization and must be recorded accurately in the promotion PRs. Verify actual deployment logs and the production UI before reporting the running application as updated.

### Expense tax, action queue, inventory badge, and expense-to-PV E2E (2026-12-08)

Expense entry now uses free-text line names, configured taxes, and all contacts with their contact type. The detail form supports tax-invoice attachments and shows the tax breakdown; the expense list shows up to five role-eligible actions with a link to the full queue. The stock-transfer tab displays the same approval count as the inventory sidebar. Payment Voucher creation no longer sends `paymentSchedule`; the backend derives it from the approved Payment Request. No schema migration is required.

The local browser E2E created and verified `EXP/2026/12/0007` with Rp111.000 total (PPN 11%), submitted and approved `PR/2026/12/0013`, then issued `PV/2026/12/0006` for Rp111.000. The documents link to each other and the PV shows the inherited 8 Dec 2026 transfer date. The PV remains unpaid; the Pay action was not run. The user-provided screenshot was used as a test attachment. Production promotion is pending CI and branch promotion; manual staging smoke is skipped under the owner's pre-launch authorization. Confirm deployment workflow results before stating the production app is updated.

### PRO-120 purchasing PDF, tag, action, QR, and CBD revisions (2026-12-08)

The FPPBJ form no longer asks for a department, the quote line shows its total and permits an empty specification, vendor bills can be filtered by tag, and five purchase lists open the shared action queue. Public purchase-signature verification has explicit valid, invalid, and unavailable states. CBD order and bill-source views distinguish physical commercial items from the billing identity without changing the bill payload. Receipt detail also reads bill references supplied with the receipt when a related bill is outside the paginated list. The `purchases` migration row remains unchanged; no schema migration is required.

The local frontend was checked against read-only production Demo Site data. FPPBJ/2026/12/0039 and PR/2026/12/0040 PDFs rendered without clipping; the real public signature token verified successfully after handling the API's formatted WIB timestamp. PO/2026/12/0017 displayed its CBD commercial item, and the action queue and tag filter were exercised. No purchase document was created or changed during these checks. FPB/2026/12/0015 is marked `Sudah difaktur` but has no settlement bill reference in its production receipt response; BE must confirm whether this historical record should be backfilled or whether the transition only applies to new receipts. Do not claim that receipt's settlement bill was verified. CI, branch promotion, staging deployment, and production deployment remain to be checked separately.

### PRO-152 frontend interface follow-up (2026-12-10)

The account and purchasing detail changes were merged to `develop-frontend` in [PR #465](https://github.com/Indoland-Manajemen-Properti-Terpadu/jurnal-fe/pull/465) and promoted to `staging` in [PR #466](https://github.com/Indoland-Manajemen-Properti-Terpadu/jurnal-fe/pull/466). Typecheck, lint, all three unit test shards, and the production build passed on both PRs. No schema migration is required.

The staging workflow [#48489119709](https://github.com/Indoland-Manajemen-Properti-Terpadu/jurnal-fe/actions/runs/48489119709) built and pushed the image. Its SSH step reported `no such service: frontend-staging` for both Compose pull and up, despite a green workflow result. The staging application was therefore not proven updated, and manual staging smoke remains unverified. Production promotion and deployment must be checked separately.

### PRO-153 petty cash advance journal flow (2026-12-10)

The frontend updates for petty cash advance account mapping, journal references, reimbursement previews, reconciliation, account-scoped query state, and detail drawer layout were merged to `develop-frontend` in [PR #470](https://github.com/Indoland-Manajemen-Properti-Terpadu/jurnal-fe/pull/470) (`028adef3`). Typecheck, lint/format, all three unit-test shards, and production build passed in PR CI. No schema migration is required.

Promotion to `staging` and `main-frontend` is in progress. Demo Site UAT, the same-tab QA-to-finance2 account-switch smoke, and final drawer-spacing visual verification remain pending. Generic ticket findings 1–5 still need reproduction details and are outside this patch; point 6 was completed by Zaki and excluded; the point 8 account lock is expected after journal use. Do not report staging or production as updated until the deployment and UI checks are verified.

### PRO-120, petty cash declaration, and report catalog follow-ups (2026-12-11)

Three frontend follow-ups were merged to `develop-frontend`: [PR #484](https://github.com/Indoland-Manajemen-Properti-Terpadu/jurnal-fe/pull/484) updates PRO-120 Payment Voucher approval controls and voucher status presentation; [PR #483](https://github.com/Indoland-Manajemen-Properti-Terpadu/jurnal-fe/pull/483) fixes the petty cash PPh declaration checkbox so it can be unchecked without crashing, with a regression test; and [PR #485](https://github.com/Indoland-Manajemen-Properti-Terpadu/jurnal-fe/pull/485) aligns the financial report catalog order and visuals with the prototype while preserving category sections. All three PR CI runs passed lint/format, typecheck, production build, and the three unit-test shards. No database schema migration is required.

Manual staging UI smoke was not run under the existing pre-launch authorization. This entry does not claim staging or production deployment; verify each deployment workflow and its host-level logs separately before reporting the running application as updated.

### Staging to production promotion (2026-12-28)

The owner requested promotion of the complete current `staging` frontend to `main-frontend`. The batch includes the payment list revision, settings imports (PRO-190), purchase and sales exports, opening balance and sales invoice imports, and fixed asset imports. PR #613 merged `dev` into `staging`; its CI passed, and staging deployment run #52236202757 reported the frontend container healthy. The subsequent staging commit `aeec97ce` changes only a period-closing test, so it does not change the deployed application code. Its deployment run failed at the source-branch guard.

The repository does not document a staging frontend URL, so manual UI smoke remains unverified. Production PR CI, production deployment logs, and the running production UI must be checked separately before reporting the release as live.
