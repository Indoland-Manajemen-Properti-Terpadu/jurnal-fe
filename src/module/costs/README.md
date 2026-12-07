# Costs

Operational expenses without a purchase order. The feature records expense invoices as the `biaya` type in the shared PurchaseBill collection, so approved pay-later expenses can use the existing Payment Request and payment voucher flow.

## Routes

| Route                    | Screen                                                             |
| ------------------------ | ------------------------------------------------------------------ |
| `/finance/cost`          | Expense list, filters, and summary cards                           |
| `/finance/cost/new`      | Create a draft expense                                             |
| `/finance/cost/:id`      | Expense detail, Accounting verification, decision log, and history |
| `/finance/cost/:id/edit` | Edit a draft or returned expense                                   |

The detail header provides a visible “Salin tautan” action that copies the current detail URL.

## API

- `GET /v1/purchase-bills/expenses` lists Biaya with server summaries.
- `POST /v1/purchase-bills/expenses` creates a draft; `PUT /:id` updates a draft or returned expense.
- `POST /:id/attachments` uploads proofs; `POST /:id/submit` submits the expense.
- `POST /:id/verify`, `/return`, `/approve`, `/reject`, and `/cancel` perform the controlled workflow.
- Settlement requests use `/v1/purchase-bills?type=all` so the existing Payment Request picker can select both invoices and costs.

The application form records gross line values, vendor, department, due date or direct payment source, memo, and proof files. Accounting assigns the expense account per line, decides whether that line includes PPN, and chooses one PPh type for the whole document (none, PPh 23 at 2%, or PPh 21 at 2.5%). PPh is calculated from the document's total DPP. Separate expenses should be submitted when a bill mixes services subject to PPh with goods that are not; Accounting may return a mixed expense. Per-line PPh is a future enhancement, not part of PRO-145. Expense approval levels remain saved in Settings > Alur Persetujuan but are temporarily disabled for new submissions; Accounting verification posts the journal directly. Existing documents with a saved approval plan continue their current approval flow.

The verification picker only offers postable detail accounts in account groups 5 and 6. It excludes depreciation, amortization, purchase discounts, and purchase returns; the backend applies the same rule when verifying an expense.

An active expense cannot reuse a vendor invoice number already recorded for the same vendor. Rejected or cancelled expenses do not reserve that number.

Category, PPN, PPh, and payment calculations remain server-owned. The feature uses the existing expense navigation permission and approval menus. It supports Indonesian and English through the `costs` i18n namespace.
