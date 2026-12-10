# PRO-153 and Account Switch State Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Update the Jurnal frontend for the petty cash advance journal flow in PRO-153 and prevent one signed-in account's UI/query state from appearing after switching to another account.

**Architecture:** Keep the accounting work in the existing `settings` and `petty-cash` modules. Scope profile queries by the JWT subject and clear the shared TanStack Query cache whenever that subject changes, while resetting profile form state when the user changes. Preserve server-owned totals and permissions.

**Tech Stack:** React, TypeScript, Mantine, TanStack Query, Vitest, existing Jurnal API clients and i18n.

**Spec:** [PRO-153](https://proapps1.atlassian.net/browse/PRO-153), especially the latest FE request in comment 10501, plus the existing petty cash API contract at `docs/petty-cash/API-CONTRACT.md`.

## Global Constraints

- Work only in `jurnal-fe`; the backend implementation is already on `main-backend` at `e298dd7`.
- Point 6, “Link baru membawa state lama,” is complete by Zaki and excluded from this work.
- Preserve routes, permission checks, approval stages, and `Idempotency-Key` behavior.
- New journal fields may be absent on legacy records; the UI must continue to render those records.
- The backend owns posted totals, preview lines, reconciliation status, and precision; do not recompute accounting values in the frontend.
- Before implementation, inspect the matching role and flows in the Jurnal ProApps UI reference and verify the latest request/response shapes against the development Demo Site or Postman collection.
- Use only synthetic Demo Site records for any write-based UAT. Do not change production or backend data.
- The generic description findings for product receivable account, adjustment date filter, general-ledger ordering, Midtrans transfer journals, and receipt journal timing lack reproduction steps and are not included as code changes in this plan. Triage them separately; add a frontend fix only when evidence ties it to the petty cash advance contract or a separately approved scope.
- The separately reported logout/account-switch stale-state bug is included: switching from `qa-site@proapps.id` to `finance2@proapps.id` must not reuse the prior account's profile, cached API data, or mounted profile-form values.
- Do not commit, push, open a PR, or promote a release unless requested.

## Execution status — 2026-12-10

- Implemented the account mapping, advance journal references and `canVerify` gate, reimbursement disbursement preview and amount guard, reconciliation fields/precision, and account-subject cache reset.
- `npm run typecheck` passed. No automated tests were added or run under the current session instruction; Demo Site write-based UAT and same-tab account-switch smoke remain unverified.
- Contract review used Jira comment 10501, saved Postman request definitions, and `docs/petty-cash/API-CONTRACT.md`. The linked backend guide was unavailable through the repository connector, and no live response was captured.
- Point 6 stays excluded. Generic findings 1–5 remain triage-only without reproduction steps; point 8 account locking remains expected behavior after journal use.

## Current Code Map

- Settings account mapping: `src/module/settings/presentation/pages/AccountMappingPage.tsx`, `src/module/settings/domain/settingTypes.ts`, `src/module/settings/domain/accountOptions.ts`, and `src/module/settings/presentation/hooks/useAccountOptions.ts`.
- Petty cash DTO and domain mapping: `src/module/petty-cash/infrastructure/pettyCashDto.ts`, `src/module/petty-cash/infrastructure/pettyCashMappers.ts`, and `src/module/petty-cash/domain/pettyCashEntities.ts`.
- Advance detail/actions and cache refresh: `AdvanceDetailDrawer.tsx`, `AdvanceActions.tsx`, `useAdvanceMutations.ts`, and `useRefreshPettyCash.ts` under `src/module/petty-cash`.
- Reimbursement preview/detail/disbursement: `pettyCashReplenishmentApi.ts`, `ReplenishmentActions.tsx`, `ReplenishmentDetailDrawer.tsx`, `JournalPreview.tsx`, and `ReplenishmentWizard.tsx`.
- Reconciliation: `src/module/petty-cash/domain/reports.ts`, `src/module/petty-cash/infrastructure/pettyCashReportApi.ts`, and `src/module/petty-cash/presentation/components/reports/ReconciliationReport.tsx`.
- Auth/session state: `src/lib/http/useAuthQueryScope.ts`, `src/store/useAuthentications.ts`, `src/App.tsx`, and the profile query/form files under `src/module/profile`.

---

### Task 1: Confirm remaining findings and the backend contract

**Files:**
- Read: `docs/petty-cash/API-CONTRACT.md`
- Read: `src/module/petty-cash/README.md`
- Inspect: Jurnal ProApps UI reference and the Postman requests linked from PRO-153

**Interfaces:**
- Consumes: Jira issue description and comment 10501; backend contract `PETTY_CASH_ADVANCE_JOURNALS.md`.
- Produces: a finding-by-finding record of reproduction status, owning module, and observed response fields for points 1–5, 7, and 8.

- [ ] Inspect the petty cash settings, advance detail, reimbursement, and reconciliation screens in the UI reference before editing.
- [x] Check the latest saved request/assertion shapes and local API contract for `petty_cash_advance`, advance journal fields, reimbursement previews/disbursement preview, and reconciliation. Live response shapes remain unverified.
- [ ] Reproduce the petty cash reimbursement/settlement finding (point 7) and account-lock finding (point 8) with synthetic Demo Site data; record the observed status and relevant IDs without changing production.
- [x] Check the five generic findings for reproduction evidence. The ticket does not include steps to reproduce them, so they remain separate from this implementation; point 6 is already complete and gets no code or retest task here.
- [ ] Confirm whether the backend returns `canVerify`, the exact journal ID shapes, the reimbursement disbursement-preview endpoint, and the `precision` field before encoding those fields in the frontend types.

**Exit condition:** The latest Jira comment and actual development response shapes agree. Any mismatch is recorded for the backend owner before implementation; do not invent a frontend payload.

---

### Task 2: Add the petty cash advance account mapping

**Files:**
- Modify: `src/module/settings/domain/settingTypes.ts`
- Modify: `src/module/settings/domain/accountOptions.ts`
- Modify: `src/module/settings/presentation/pages/AccountMappingPage.tsx`
- Modify: `src/module/settings/presentation/hooks/useAccountOptions.ts` if the existing selector needs the full account metadata
- Test: `src/module/settings/domain/accountOptions.test.ts`
- Test: add `src/module/settings/presentation/pages/AccountMappingPage.test.tsx`

**Interfaces:**
- Consumes: mapping row `petty_cash_advance` returned by the existing settings API.
- Produces: an editable mapping row in group `other` with the server label `Uang Muka Karyawan (Kasbon Kas Kecil)` and eligible account choices only.

- [ ] Add a failing domain test proving eligible choices include only active, postable AR/ALL accounts and exclude head, contra, and Cash & Bank accounts.
- [ ] Run `yarn vitest --run src/module/settings/domain/accountOptions.test.ts` and verify the new filter case fails.
- [x] Preserve the server-seeded mapping row and save it with the existing account-mapping endpoint; do not create a second row or add an endpoint.
- [x] Use the available account metadata for the AR/ALL, active, postable, head, contra, and Cash & Bank restrictions.
- [ ] Add a page test that the mapping appears in the Other group, displays its server label, and cannot select an excluded account.
- [ ] Run `yarn vitest --run src/module/settings/domain/accountOptions.test.ts src/module/settings/presentation/pages/AccountMappingPage.test.tsx`.

**Exit condition:** Admins can configure the server-seeded mapping, and the selector cannot choose an account excluded by the backend contract. An unset mapping leaves the existing `DEFAULT_ACCOUNT_NOT_CONFIGURED` server error visible in the advance flow.

---

### Task 3: Show advance journal references and respect verification eligibility

**Files:**
- Modify: `src/module/petty-cash/infrastructure/pettyCashDto.ts`
- Modify: `src/module/petty-cash/domain/pettyCashEntities.ts`
- Modify: `src/module/petty-cash/infrastructure/pettyCashMappers.ts`
- Modify: `src/module/petty-cash/domain/pettyCashAccess.ts` and `src/module/petty-cash/presentation/components/AdvanceActions.tsx` if the confirmed `canVerify` field must further gate actions
- Modify: `src/module/petty-cash/presentation/components/AdvanceDetailDrawer.tsx`
- Modify: `src/module/petty-cash/presentation/hooks/useRefreshPettyCash.ts` only if the existing invalidation misses a relevant cash-book or journal query
- Test: `src/module/petty-cash/infrastructure/pettyCashAdvanceApi.test.ts`
- Test: add focused tests for advance journal links and verify-action gating

**Interfaces:**
- Consumes: optional `advanceAccount`, `disbursementJournal`, `cashSettlementJournals[]`, `settlementJournal`, and `canVerify` fields from advance detail.
- Produces: normalized optional fields on `AdvanceRecord`; links use each journal's ID and the existing journal detail route.

- [x] Add optional DTO/domain mapping for the new journal fields and normalize omitted legacy values safely.
- [ ] Run `yarn vitest --run src/module/petty-cash/infrastructure/pettyCashAdvanceApi.test.ts` and verify the new mapping cases fail first.
- [x] Add journal links to the advance detail for disbursement, cash settlement, and final finance settlement journals; render the account only when present.
- [x] Gate custodian/finance verification when the response explicitly sets `canVerify` false, preserving current role, status, and separation-of-duties rules when it is absent.
- [x] Extend action refreshes to journal history and account lists; the existing petty-cash invalidation already refreshes advance detail, fund/cash book, and reports.
- [ ] Test legacy records, positive settlement, zero expense/full return, and hidden verification actions when `canVerify` is false.

**Exit condition:** New journal IDs open the correct journal detail, legacy advances still load, and the UI offers verification only when the API and current approval rules allow it.

---

### Task 4: Prevent duplicate expense posting in reimbursement and pass the reviewed payout amount

**Files:**
- Modify: `src/module/petty-cash/infrastructure/pettyCashDto.ts`
- Modify: `src/module/petty-cash/domain/pettyCashEntities.ts`
- Modify: `src/module/petty-cash/infrastructure/pettyCashMappers.ts`
- Modify: `src/module/petty-cash/infrastructure/pettyCashEndpoints.ts` and `src/module/petty-cash/infrastructure/pettyCashReplenishmentApi.ts` for the confirmed disbursement-preview call and `expectedTotalAmount`
- Modify: `src/module/petty-cash/presentation/components/ReplenishmentActions.tsx`
- Modify: `src/module/petty-cash/presentation/components/ReplenishmentDetailDrawer.tsx`
- Modify: `src/module/petty-cash/presentation/components/JournalPreview.tsx` if the existing preview display needs to distinguish already-posted voucher costs
- Test: `src/module/petty-cash/infrastructure/pettyCashCountsAndReplenishments.test.ts`
- Test: add focused tests for mapper output and reimbursement disbursement confirmation

**Interfaces:**
- Consumes: optional `expenseJournal` on `items[].voucher`; server `datedJournalPreview`, `expenseBreakdown`, `taxBreakdown`, full `voucherTotal`/`totalAmount`, and disbursement-preview total.
- Produces: a preview that shows only costs/tax still to post while keeping full reimbursement totals, and a disbursement request that includes the preview's `expectedTotalAmount`.

- [x] Extend reimbursement DTO/domain mapping to carry `expenseJournal` without breaking list records that contain only voucher IDs.
- [ ] Test mixed old/new vouchers: an existing `expenseJournal` removes its expense/tax from the new journal preview but remains in the full voucher and payout totals.
- [x] Keep journal preview, expense breakdown, and tax breakdown server-owned; do not reconstruct journal lines from voucher amounts.
- [x] Load the documented disbursement preview when the user opens the confirmation and send its exact `expectedTotalAmount` with the request.
- [x] If the server reports an amount change, reload the preview and require another user confirmation before sending the new amount.
- [ ] Run `yarn vitest --run src/module/petty-cash/infrastructure/pettyCashCountsAndReplenishments.test.ts` plus the new reimbursement component tests.

**Exit condition:** Mixed old/new reimbursements show the full reimbursed amount, avoid posting a previously journaled cost twice, and only disburse the amount the user reviewed.

---

### Task 5: Use server GL reconciliation values and site precision

**Files:**
- Modify: `src/module/petty-cash/domain/reports.ts`
- Modify: `src/module/petty-cash/infrastructure/pettyCashReportApi.ts`
- Modify: `src/module/petty-cash/presentation/components/reports/ReconciliationReport.tsx`
- Modify: `src/i18n/locales/id/pettyCash.ts` and `src/i18n/locales/en/pettyCash.ts` for any new labels
- Test: `src/module/petty-cash/infrastructure/pettyCashReportApi.test.ts`
- Test: add or extend a reconciliation report component test

**Interfaces:**
- Consumes: `expectedGlBalance`, `glDifference`, `isOk`, `postedAdvanceAmount`, `postedVoucherAmount`, and site `precision` from the report response.
- Produces: reconciliation rows and displayed totals based on the API response, with legacy fields handled as optional only where the API confirms older responses.

- [ ] Add a report API test for the new response fields and ensure a missing optional field from a legacy record does not crash rendering.
- [x] Use `expectedGlBalance`, `glDifference`, and `isOk` from the server; show posted advance/voucher totals as context for GL that no longer equals the fund ceiling.
- [x] Format site-reported amounts using the returned precision without changing the global currency formatter's behavior in unrelated screens.
- [x] Keep cash-book differences and imprest balance checks separate from GL balance; do not infer `isOk` from a client-side comparison with `pagu`.
- [ ] Run `yarn vitest --run src/module/petty-cash/infrastructure/pettyCashReportApi.test.ts` and the focused reconciliation component test.

**Exit condition:** The report agrees with the backend's GL expectation, difference, status, posted totals, and numeric precision.

---

### Task 6: Isolate cached and mounted state when the account changes

**Files:**
- Create: `src/lib/http/authQueryCache.ts`
- Modify: `src/App.tsx`
- Modify: `src/module/profile/presentation/hooks/useProfileQueries.ts`
- Modify: `src/module/profile/presentation/pages/ProfilePage.tsx`
- Modify: `src/module/profile/README.md`

**Interfaces:**
- Consumes: the current JWT subject exposed by `readTokenSubject` and auth-store token changes.
- Produces: a shared query client that drops cached data on account-subject changes, profile/access query keys scoped to the current subject, and profile inputs remounted for a different `user.id`.

- [x] Add a session-cache binding that subscribes to `useAuthStore`, compares JWT subjects (not raw token strings), cancels current queries, and clears the singleton query client when the subject changes. Token refresh for the same subject keeps its cache.
- [x] Install the binding once next to the singleton `QueryClient` in `src/App.tsx` so authentication changes share the cleanup.
- [x] Include `useAuthQueryScope()` in the profile and permissions query keys and in the profile mutation invalidation key.
- [x] Key `AccountTab` by `user.id`, so name/email inputs cannot retain the prior user's local React state after the profile response changes.
- [x] Document the per-subject cache and form behavior in `src/module/profile/README.md`.
- [ ] Manually verify QA logout → finance2 login in the same tab: header, identity card, personal fields, and site all show finance2. Check one cached tenant page after the switch to confirm old query results are not rendered.

**Exit condition:** A subject change clears the prior session's query cache, the same subject can refresh its token without losing cache, and profile inputs always belong to the current profile.

---

### Task 7: Update feature documentation and complete verification

**Files:**
- Modify: `src/module/petty-cash/README.md`
- Modify: the touched tests and Indonesian/English petty cash locale files

- [x] Document the advance journal fields, legacy-record behavior, mapping requirement, reimbursement preview rule, and reconciliation basis in the petty cash README.
- [ ] Run all focused tests listed above, then the repository typecheck, lint ratchet, and production build after implementation is approved.
- [ ] Perform a Demo Site UAT for same-as-expense, leftover returned, extra payment, zero expense/full return, rejected and resubmitted settlement, multi-stage approval, VAT, changed mapping after disbursement, mixed old/new reimbursement, and locked period.
- [ ] Verify journal links, query refresh, and account choices in the matching role; record any scenario not tested rather than marking it passed.
- [x] Review the final diff for unrelated changes and keep point 6 out of the patch.

**Exit condition:** The documented behavior matches the verified backend contract, focused checks pass, and any unverified UAT case is called out in the handoff.
