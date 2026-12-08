# Costs

Operational expenses without a purchase order. The feature records expense invoices as the `biaya` type in the shared PurchaseBill collection, so approved pay-later expenses can use the existing Payment Request and payment voucher flow.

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
- `POST /v1/purchase-bills/expenses` creates a draft; `PUT /:id` updates a draft or returned expense.
- `POST /v1/purchase-bills/expenses/preview` returns the server-calculated tax and payment preview without saving data.
- `POST /:id/attachments` uploads proofs; `POST /:id/submit` submits the expense.
- `POST /:id/verify`, `/return`, `/approve`, `/reject`, and `/cancel` perform the controlled workflow.
- Settlement requests use `/v1/purchase-bills?type=all` so the existing Payment Request picker can select both invoices and costs.

The application form records a free-text expense name, description, and gross value per line, recipient, due date or direct payment source, memo, and proof files. The submitter assigns the expense account and whether each line includes PPN, chooses one PPh type for the whole document (none, PPh 23 at 2%, or PPh 21 at 2.5%), and enters the optional tax invoice number. PPh is calculated from the document's total DPP. The form preview uses the server calculation. On submission, the site’s `EXPENSE` approval rule is copied to the expense; only a role with `canDecide` for the current level may verify or return it. Super Admin can fill any open role. The server recalculates the saved accounts and taxes and posts the journal only after the final verification decision. Separate expenses should be submitted when a bill mixes services subject to PPh with goods that are not; a verifier may return a mixed expense. Per-line PPh is a future enhancement, not part of PRO-145. Legacy documents with a saved post-verification approval plan keep their existing approval flow.

The form's account picker only offers postable detail accounts in account groups 5 and 6. It excludes depreciation, amortization, purchase discounts, and purchase returns; the backend applies the same rule when saving and verifying an expense.

The recipient picker searches all active contacts, regardless of contact type.

An active expense cannot reuse a vendor invoice number already recorded for the same vendor. Rejected or cancelled expenses do not reserve that number.

PPN, PPh, and payment calculations remain server-owned. Drafts store the selected expense account and tax settings in the existing bill item and withholding fields; no schema change is needed. The feature uses the existing expense navigation permission and approval menus. It supports Indonesian and English through the `costs` i18n namespace.
