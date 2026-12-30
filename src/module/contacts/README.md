# contacts

Contact master data (customers, vendors, employees and other parties): list with stats, create, edit, archive, detail with a read-only profile, and a per-contact sales transaction view. It also manages contact groups and Excel import, export and template download.

## Routes (`src/router/routes.ts`)

| Constant                       | Path                                     | Page                                                                                     |
| ------------------------------ | ---------------------------------------- | ---------------------------------------------------------------------------------------- |
| `routes.contacts.main`         | `/contact`                               | `ContactMainPage` (list, form modal, groups modal, shared import modal, archive confirm) |
| `routes.contacts.add`          | `/contact/add`                           | `AddContactPage`                                                                         |
| `routes.contacts.detail`       | `/contact/:idAccount`                    | `DetailContactPage` (view and edit)                                                      |
| `routes.contacts.transactions` | `/contact/:idAccount/transaction-detail` | `TransactionDetailByContactPage`                                                         |

`/kontak` (`routes.legacyPaths.contacts`) redirects to `/contact`. `index.ts` exports the four pages plus `fetchContacts` and `fetchPaymentTerms` (used by sales) and `ContactQuickCreateModal` (the full contact form for another feature, e.g. a new vendor from an asset; `initialContactType` preselects the type). A contact carries `needsReview` when the API created it automatically.

## Endpoints (`CONTACT_ENDPOINTS` in `infrastructure/contactApi.ts`)

`/v1/contacts` (list, create), `/v1/contacts/:id` (read, update), `/v1/contacts/:id/archive` and `/v1/contacts/:id/unarchive`, `/v1/contacts/groups` and `/groups/:id`, `/v1/contacts/export`, `/v1/contacts/import/template`, `/v1/contacts/import` (preview only), `/v1/contacts/commit/import`, `/v1/payment-terms`, `/v1/accounts/filtered?category=AP|AR`, `/v1/sales/customer/:id` and `/export`. Chart-of-accounts options come from `@/module/chart-of-accounts` (`getJournalAccounts`). `contactSync` is declared but unused.

## Layers

- `domain/`: pure types and rules, with tests. `contactFormat` (display helpers), `contactForm` (default form values and validation), `contactRegion` (province and city options, an unknown saved value stays selectable at the top), `contactAccount`/`contactAccountOptions` (account id extraction and option building), `contactTransactions` (sales filtering for the transaction view).
- `infrastructure/`: `contactApi` (HTTP), `contactDto` (wire types), `contactMapper` (`mapContact`, `mapPagination`, `buildContactPayload`).
- `presentation/`: pages, components (`form`, `detail`, `tables`, `stats`, `transactions`) and hooks.

## Domain rules

- Credit limits (`maxReceivable`, `maxPayable`) are money: a non-number or non-finite amount becomes 0, otherwise it is rounded half up to the cent (`roundToCents`).
- Payload: text fields are trimmed and empty strings become `null`; blank emails are dropped; bank accounts need both a bank name and an account number; when shipping is "same as billing" it copies billing; `external_id` is sent on create only; the payment term falls back to 0.
- Contact account selectors offer active, postable leaf accounts in `AR` for receivables and `AP` for payables. Clearing either optional mapping sends `null`. Import remains a spreadsheet upload with no per-row account selector; the API validates any account references included in the file.
- Input rules (`contactInput`): identity number (KTP 16 digits, SIM 12-14 digits, passport 6-9 letters and digits), NPWP (15 or 16 digits), mobile (9-15), office phone (6-15), postal code (5) and bank account number (5-20) accept digits only; typing or pasting drops other characters, and all are optional but validated when filled. A bank row needs both bank name and number. Saved values load with non-digits stripped. A failed submit jumps to the first tab holding an error.
- Mapper fallbacks accept both camelCase and snake_case from the server; a missing display name becomes the translated "unnamed".
- Pagination falls back to `pages`, then to `ceil(total / limit)` with a minimum of 1.
- Transaction view: status tabs and overdue/paid derivation live in `useContactTransactionView` (covered by tests).

## State

TanStack Query. Keys are in `contactKeys` (`useContactQueries.ts`); all contact queries sit under `['contacts', ...]`, so saving, archiving or importing invalidates `contactKeys.all` and group mutations invalidate only `contactKeys.groups`. Account options and payment terms use their own keys (`contact-account-options`, `contact-payment-terms`). Form state is local (`useContactForm`), nothing is persisted client-side.

## i18n

Namespaces `contacts` (spread from `contactsForm.ts` in each locale) and `contactDetail`, both `id` and `en`, with key-parity tests under `src/i18n/locales`.

## Import, void invoices and group delete

- The shared master-data import modal accepts `.xlsx` and UTF-8 CSV files up to 5 MB and 5,000 rows. Menu `JP-CNTCT` read access downloads the template; create access previews and commits. It displays row-level errors and allows commit only when the preview is valid and carries a token. Commit posts the same file and preview token; on success all contact queries are invalidated. A preview never reports success or changes data.
- The invoice tab of a contact labels an invoice by the server's `displayStatus` (the plain status also comes as `SENT` or `PARTIAL_PAID`). A void invoice appears only in the full list, not under Belum lunas, Lunas, Jatuh tempo or Draf (`filterSalesByStatus`).
- Deleting a contact group asks first (`ConfirmModal` in `ContactGroupsModal`).

## Deep-import exceptions (sales)

Four imports reach into `@/module/sales` internals and trip `import/no-restricted-paths`:
`infrastructure/contactApi.ts` (`saleMapper`), `infrastructure/contactMapper.ts` (`saleMoney`), `presentation/components/tables/TransactionTableRow.tsx` and `presentation/components/transactions/formatAmount.ts` (`saleFormat`). `sales` already imports `@/module/contacts` (`fetchContacts`, `fetchPaymentTerms`), and its index also exports pages, so switching to `@/module/sales` for values would add an `import/no-cycle` edge. The clean fix is moving the pure helpers (`saleMoney`, `saleFormat`) and the sale mapper to a shared location in a later milestone.

## Known gaps

- The empty `catch {}` blocks around `mutateAsync` in `ContactGroupsModal` swallow the rejection on purpose because the mutation hooks show an error notification. `ContactMainPage` (save, archive), `DetailContactPage` (save, archive) and `AddContactPage` call `mutateAsync` with no catch, so failures there are unhandled rejections (the notification still shows and the modal stays open). Left unchanged to keep behavior.
- Contact import has API, hook and modal coverage (`contactApi.test.ts`, `useContactQueries.test.tsx`, `ContactImportModal.test.tsx`); group modal component tests are still absent.
- `contactSync` endpoint constant is unused.

The export (`/v1/contacts/export`) sends the list's search, contact type and archived filter, so the file matches what is on screen (PRO-72).
