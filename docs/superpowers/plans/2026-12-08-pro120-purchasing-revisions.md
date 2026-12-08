# PRO-120 Purchasing Revisions Implementation Plan

> **For agentic workers:** Use the repository's implementation workflow task by task. Complete each checked item before promoting a release.

**Goal:** Align purchasing FE with the five PRO-120 comments and the approved prototype without duplicating PDF or accounting logic owned by BE.

**Architecture:** Keep rendering and form state in `src/module/purchases/presentation`, validation in its domain layer, API mapping in infrastructure, and copy in both purchase locales. Let BE generate PDFs and the CBD settlement bill; FE displays the resulting documents and links.

**Tech Stack:** React, TypeScript, Mantine, TanStack Query, Vitest.

**Spec:** [PRO-120 comments 10478, 10479, 10481, 10482, 10483](https://proapps1.atlassian.net/jira/browse/PRO-120) and [FE handoff for purchasing PDFs and bill tags](https://chatgpt.com/space/page_e93122bccc808191943a389fd9f42571), read on 8 Dec 2026.

## Global constraints

- Inspect the live purchasing prototype before implementing UI details and compare the handoff's documented states with the actual screens. Confirm API behavior against Postman All Features and an authorized environment, especially CBD fields and action response shape.
- Retain bilingual `id`/`en` copy and existing purchasing access checks. Do not reproduce BE PDF templates or create settlement invoices on the client.
- Implementation is on `codex/pro120-purchasing-revisions`, branched from `develop-frontend`.
- Each task below should be a separately reviewable commit. Release through protected-branch PRs and verify API-backed states locally before promotion.

## Task 1 — Contract and prototype inventory

**Files:** `src/module/purchases/README.md`, `src/module/purchases/infrastructure/purchaseApi.ts`, relevant prototype screens.

- [x] Read the handoff: PR PDF is `GET /v1/purchase-payment-requests/:requestId/print`; public QR lookup is `GET /v1/purchase-signatures/:token`; bill filter uses `tag`; action list is `GET /v1/purchase-dashboard/actions` and its modal paginates in FE.
- [ ] Inspect FPPBJ, quote, PO/SPK, FPB/BAPP, PR, vendor bill, five document lists, and public QR verification states in the live prototype.
- [ ] Confirm the handoff contract in Postman/API responses, including CBD `commercialItems[]` and `lines[].displayItem`, settlement bill linkage, and optional FPPBJ department.
- [ ] Compare the contract with the existing API adapters and document any mismatch before changing payloads.

**Done when:** Every API-dependent task below has a verified endpoint and state matrix; BE-owned PDF and CBD behavior is identified explicitly. A merge to `main-backend` alone is not treated as proof of production deployment.

## Task 2 — FPPBJ without department

**Files:** `src/module/purchases/domain/requestForm.ts`, `src/module/purchases/presentation/pages/{RequestFormPage,RequestDetailPage}.tsx`, `src/module/purchases/presentation/components/requests/{RequestInfoSection,SubmitRequestDialog}.tsx`, `src/module/purchases/presentation/components/lists/RequestList.tsx`, purchase locales and focused tests.

- [ ] Remove the department input, validation, and write payload after confirming the BE optional-field contract.
- [ ] Remove department from detail, list, and submit summary; keep historical documents readable without displaying the removed field.
- [ ] Check the four approval/signature labels and ordering against the prototype; PDF content remains BE-owned.

**Done when:** A new FPPBJ can be saved and submitted without department and all named FE surfaces match the prototype.

## Task 3 — Vendor quote line totals and optional specification

**Files:** `src/module/purchases/domain/quoteForm.ts`, `src/module/purchases/presentation/components/procurement/QuoteLinesSection.tsx`, purchase locales and focused tests.

- [ ] Remove the specification-required rule while keeping length validation and preserving entered specifications.
- [ ] Display price × quantity for every quote line and subtotal at the position and rounding shown in the prototype, using existing estimate logic.
- [ ] Check quote submission against the confirmed BE validation and pricing response.

**Done when:** Empty specification is accepted, line totals respond to price edits, and subtotal matches the server's saved figures.

## Task 4 — Vendor bill tags and list filter

**Files:** `src/module/purchases/presentation/components/bills/BillAdditionalFields.tsx`, `src/module/purchases/presentation/components/lists/BillList.tsx`, `src/module/purchases/presentation/components/shared/{ListShell,useListState}.tsx`, purchase query/API adapters, locales and focused tests.

- [ ] Confirm that the existing bill form `tagIds` field maps to optional `tags: string[]` on create/edit, restores from saved data, and uses site-scoped `GET /v1/tags` options; show saved tags on bill detail.
- [ ] Add `tag=<tagId>` filtering to `GET /v1/purchase-bills` and preserve search, status, pagination, and URL/list state conventions. Check that the list summary follows the filter.
- [ ] Show selected/clear states and empty results as in the prototype.

**Done when:** A saved bill's tags persist and the list filter returns only matching bills across pages.

## Task 5 — “Perlu tindakan Anda” on five lists

**Files:** `src/module/purchases/presentation/pages/PurchaseListPage.tsx`, list components for requests/orders/receipts/bills/payments, shared list/action components, purchase query/API adapters, locales and focused tests.

- [ ] Inspect the prototype's modal content, actions, count, page size, permission, loading, empty, and error states for each list.
- [ ] Add the action button to the five specified pages and use one shared modal with five `data.items` per page, badge count from `data.total`, and server order preserved.
- [ ] Navigate to document detail or run actions only according to existing permission and server action flags; refresh list/count after an action.

**Done when:** All five pages expose the same prototype pattern, client-side pagination shows five actions per page, `target` opens the correct destination, and unauthorized actions are absent.

## Task 6 — Purchasing PDFs and public QR verification

**Files:** `src/module/purchases/presentation/components/paymentRequests/PaymentRequestActionBar.tsx`, `src/module/purchases/infrastructure/purchaseApi.ts`, the public route registration following existing router conventions, a public purchase-signature page/module, locales and focused tests.

- [ ] Compare existing download actions against `GET /v1/purchase-requests/:requestId/print`, `GET /v1/purchase-orders/:orderId/print`, `GET /v1/goods-receipts/:receiptId/print`, and `GET /v1/purchase-payment-requests/:requestId/print`. Confirm filenames, loading, errors, access, and `application/pdf`; add or adjust actions only where needed.
- [ ] Implement public route `/verify/purchase-signature/:token` outside the authenticated shell; fetch `GET /v1/purchase-signatures/:token` without auth and render `data: { number, action, name, title, at }` with WIB time. Cover valid, 404, loading, and network-error states.
- [ ] Confirm the FE demo host resolves the route and coordinate `APP_BASE_URL` on the BE deployment with the backend/ops owner; verify an issued QR URL end to end. PDF generation with signatures fails when this variable is missing.

**Done when:** PR PDF downloads correctly and scanning a generated QR opens a working read-only verification page. PDF header, signature QR placement, and vendor-signature removal are verified on BE output.

## Task 7 — CBD commercial items and invoice display

**Files:** `src/module/purchases/domain/purchaseDocuments.ts`, `src/module/purchases/infrastructure/{purchaseDto,purchaseDocumentMappers,billSourceDto,billSourceMappers}.ts`, `src/module/purchases/presentation/components/orders/OrderSummaryCard.tsx`, CBD bill source picker and bill detail components, focused tests.

- [ ] Map `commercialItems[]` from the PO detail response and render one row per actual item with its original quantity and unit price, following the prototype.
- [ ] Map `lines[].displayItem` on the CBD bill source to show the commercial item breakdown in Catat Faktur instead of a single “Uang muka 100%” row.
- [ ] Preserve the BE billing identity when saving: `billingItemId` and `billingQuantity=1`. Treat displayed goods quantities as read-only presentation data, never as billing quantities.
- [ ] Confirm PO `PO/2026/12/0001` and its CBD invoice flow against BE commit `9e6fcad` / Postman All Features, including older orders without the new fields.

**Done when:** PO and CBD invoice screens show the commercial breakdown without changing billing payload semantics or totals.

## Task 8 — CBD 100% settlement visibility

**Files:** Purchase order/receipt/bill detail or list components and their query adapters only if the handoff exposes a new FE state; focused tests.

- [ ] Verify that receipt completion creates the settlement bill on BE and identify the returned link/status.
- [ ] Show or refresh the generated bill in the relevant FE document flow without a client-side create call.
- [ ] Check loading, delayed creation, duplicate prevention, and permission states with isolated test data.

**Done when:** The user can find the BE-generated settlement bill after receiving goods, with no duplicate FE creation.

## Final verification and release

- [ ] Verify the changed screens locally against the prototype using the authorized API, including all relevant roles and document states.
- [ ] Run focused domain/component tests, i18n parity, typecheck, formatting, lint, and build; rely on required PR CI as the promotion gate.
- [ ] Review each PDF's BE-generated header, QR and signature ordering, PR PDF, vendor-signature removal, and the public verification URL. Report BE defects separately.
- [ ] Verify PO commercial rows and CBD invoice display separately from the save payload; assert the payload still sends a single billing item with quantity 1.
- [ ] Promote only reviewed FE commits through the repository's PR flow. Check staging's actual container state because prior workflow logs showed `no such service: frontend-staging`; verify production deployment and browser behavior before reporting release complete.

## Progress on 8 Dec 2026

- FE changes for tasks 2 through 7 are committed separately. The FPPBJ form no longer writes department, quote specification is optional with a live line total, bills can be filtered by tag, five lists share a five-row action modal, and the public QR page is available without authentication.
- A real production FPPBJ PDF contains four signature QR links, with no department field. One real QR token returned a WIB-formatted `at` value; the page was corrected and successfully retested locally against that token. The valid and invalid token states were checked in the browser.
- Production FPPBJ/2026/12/0039 links to CBD PO/2026/12/0017. The local PO detail correctly shows the physical Toner Printer Laser row, one piece at Rp 1,500,000, instead of the accounting advance row.
- The related FPB/2026/12/0015 is marked billed, but its production detail has zero linked bills and the PO only shows the advance bill. The automatic settlement invoice in task 8 is not proven by this fixture; BE must confirm whether generation applies retroactively and investigate the missing link. FE does not create a substitute invoice.
- CBD bill source display and POST identity are covered by focused mapper tests, but a still-open production CBD source for a safe save-flow test has not been identified. The PDF content and QR route are BE/ops dependent after FE deployment.
