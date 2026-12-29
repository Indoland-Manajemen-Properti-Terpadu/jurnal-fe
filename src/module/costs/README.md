# Costs

Operational expenses without a purchase order. The feature records expense invoices as the `biaya` type in the shared PurchaseBill collection, so approved pay-later expenses can use the existing Payment Request and payment voucher flow.

The posted-expense summary labels the selected document period. An empty filtered period uses the filtered empty state. Reversed custom dates in a URL are ordered before the list query is sent.

## Routes

| Route                    | Screen                                                             |
| ------------------------ | ------------------------------------------------------------------ |
| `/finance/cost`          | Expense list, filters, and summary cards                           |
| `/finance/cost/new`      | Create a draft expense                                             |
| `/finance/cost/:id`      | Expense detail, role-based verification, decision log, and history |
| `/finance/cost/:id/edit` | Edit a draft or returned expense                                   |

The detail header provides a visible “Salin tautan” action that copies the current detail URL.

## API

- `GET /v1/purchase-bills/expenses` lists Biaya with server summaries.
- `GET /v1/purchase-bills/expenses/export?format=pdf|xlsx|csv` exports all list matches across pages using the current filters. `GET /v1/purchase-bills/expenses/:id/export?format=pdf|xlsx|csv` exports the open document. The server owns file contents and monetary totals.
- `POST /v1/purchase-bills/expenses` creates a draft; `PUT /:id` updates a draft or returned expense.
- `POST /v1/purchase-bills/expenses/preview` returns the server-calculated tax and payment preview without saving data.
- `POST /:id/attachments` uploads proofs; `POST /:id/submit` submits the expense.
- `POST /:id/verify`, `/return`, `/approve`, `/reject`, and `/cancel` perform the controlled workflow.
- `GET /tags` and `POST /tags` under `/v1/purchase-bills/expenses` list or create site-scoped tags using expense read/create rights. Draft tags are saved as tag IDs, and the list accepts a `tag` ID filter.
- Settlement requests use `/v1/purchase-bills?type=all` so the existing Payment Request picker can select both invoices and costs.

The application form records a free-text expense name, description, and bill price per line, recipient, due date or direct payment source, memo, tags, and proof files. Tags can be picked from the site's tag list or created from the form; the list filter uses the selected tag ID. The PPN 11% option comes from configured taxes in Settings > Taxes; the current expense API only accepts a PPN boolean and computes the 11% rate, so other configured rates are not offered. Each line can use no PPN or the configured PPN 11%; the price-includes-tax switch determines whether a taxable line's entered price is already inclusive. The frontend maps tax-exclusive prices to the inclusive gross amount accepted by the existing expense API, and the preview remains server-calculated. The submitter assigns the expense account, selects no PPh or a configured PPh tax from Settings > Taxes, enters the optional tax invoice number, and may attach an optional tax invoice. The backend resolves the selected tax within the current site and uses its configured rate and purchase account (or the site's purchase withholding payable mapping) for calculation and posting. The selected tax ID, rate, code, and account are retained so later setting changes do not rewrite an existing draft. Legacy expenses without a tax ID keep their saved withholding values during verification. The existing expense attachment endpoint does not distinguish tax-invoice files from other attachments, so both upload areas are stored together with the expense's generic attachments. PPh is calculated from the document's total DPP. On submission, the site's `EXPENSE` approval rule is copied to the expense; only a role with `canDecide` for the current level may verify or return it. Super Admin can fill any open role. The server recalculates the saved accounts and taxes and posts the journal only after the final verification decision. Separate expenses should be submitted when a bill mixes services subject to PPh with goods that are not; a verifier may return a mixed expense. Per-line PPh is a future enhancement, not part of PRO-145. Legacy documents with a saved post-verification approval plan keep their existing approval flow.

The form's account picker only offers postable detail accounts in account groups 5 and 6. It excludes depreciation, amortization, purchase discounts, and purchase returns; the backend applies the same rule when saving and verifying an expense.

The recipient picker searches all active contacts, regardless of contact type.

The expense list's **Perlu tindakan** trigger opens a modal with entries built from expenses filtered by pending-verification, pending-approval, unpaid, and overdue statuses. Verification and approval entries require the API's `canVerify` / `canDecide` flags plus the expense-approval update grant. New payment requests require the payment-request create grant and a posted balance. An approved request becomes a voucher action only for users with payment-voucher create permission; its CTA is **Terbitkan Payment Voucher** and opens the PV form with that request selected. Other existing request statuses link to the request detail for Super Admin. The modal sorts the longest-waiting entries first and paginates five at a time. Its filters are mutually exclusive: overdue posted expenses first, non-overdue items waiting more than seven days as stalled, and the remaining items as new. The row action button labels match the available task (verify, approve, create a payment request, issue a payment voucher, or view an existing request).

The Biaya sidebar badge uses the same role-filtered action-item query as this modal, so its count matches the modal total while filters and pagination change only the visible subset.

An active expense cannot reuse a vendor invoice number already recorded for the same vendor. Rejected or cancelled expenses do not reserve that number.

PPN, PPh, and payment calculations remain server-owned. Drafts store the selected expense account and tax setting reference plus a snapshot of the rate, code, and posting account in the bill's withholding fields. The feature uses the existing expense navigation permission and approval menus. It supports Indonesian and English through the `costs` i18n namespace.
