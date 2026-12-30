# products

Catalog of goods and services, plus the two master lists that feed it (product categories and units). Each product carries its default selling, buying and inventory settings: accounts, tax, unit price and minimum stock.

- **Routes:** `routes.products.main` (`/products`, the product list), `routes.products.categories` (`/products/categories`), `routes.products.units` (`/products/units`) and `routes.products.detail` (`/products/:id`). The three lists are separate pages shown under Inventory in the sidebar (no tabs). The router wraps both pages in `AppShellLayout`; the pages do not render it (same approach as `pending-changes`, so `AppShellLayout -> Navbar -> module -> page` cannot become an import cycle).
- **Public API (`index.ts`):** `ProductsPage`, `ProductCategoriesPage`, `ProductUnitsPage`, `ProductDetailPage`, and `fetchProducts` / `fetchTaxes` (used by the Sale module). `MasterDataPanel` and `ModuleHeader` are generic but no other module imports them, so they stay internal in `presentation/components`; if another module needs them, export them from `index.ts` (do not move them to `src/components`).
- **Endpoints** (`infrastructure/productApi.ts`, `PRODUCT_ENDPOINTS`):
  - `GET /v1/products` (`page`, `limit`, `search`), `GET|PUT|DELETE /v1/products/:id`, `POST /v1/products`. Create and update send `multipart/form-data` (`buyingInfo[...]`, `sellingInfo[...]`, `inventoryInfo[...]`, optional `image`, optional top-level `unit` id plus `buyingInfo[unit]` and `sellingInfo[unit]`).
  - `GET|POST /v1/product-categories`, `PUT|DELETE /v1/product-categories/:id`
  - `GET|POST /v1/units`, `PUT|DELETE /v1/units/:id`
  - Each import resource has `GET /:resource/import/template`, `POST /:resource/import` (preview only) and `POST /:resource/commit/import` (commit with the uploaded file and preview token). The shared modal supports products, product categories and units; it only commits a preview with zero invalid rows and a token.
  - `GET /v1/taxes`
  - `GET /v1/tags?page&limit=100` (every page) for the tag choices; product read rights are enough. `GET /v1/products?tag=a&tag=b` filters by tag id (any of them).
  - Account selects use `GET /v1/accounts/simple` for accounts the current user can post to. Sales and purchase use the documented `type=sales` and `type=purchase` filters; their category IDs are joined from `GET /v1/accounts?showArchived=1`, which also supplies labels for old selections. Receivable and inventory filter the accessible simple list to category `AR` and `PSD`. The COA list is metadata only: a saved account absent from the simple list is retained as a disabled option, never made newly selectable.
- **Layers:** `domain/` (entity types, `productFormat`, `productRules`), `infrastructure/` (API calls, DTOs with legacy field aliases, mapper), `presentation/hooks` (TanStack Query hooks, form hook, reference label hook), `presentation/components` (table, form and its sections, image panel, master data panel and modal, detail header / settings cards / audit panel, stats, toolbar), `presentation/pages`.

## Domain rules

- Unit: every product must have a base (stock) unit (top-level `unit` id, required by the form, set in the basic section). The Sales and Purchasing sections each have their own unit (`sellingInfo[unit]`, `buyingInfo[unit]`); one that matches the base unit follows it, and is sent as the base unit. No conversion between units. The API rejects an empty base unit, so a unit can be changed but not cleared.
- Account selects: sales permits `PDP` / `PLN`, purchase `HPP` / `BOP` / `BLN`, receivable `AR`, and inventory `PSD`. Category membership drives eligibility, including contra revenue; the saved account stays visible but disabled if it is no longer eligible. Turning inventory tracking off clears the inventory account and minimum stock. The form cannot change tracking while the product is in a stock count.
- Inventory: an explicit choice between "tracked" (stock item: inventory account and minimum stock) and "not tracked" (service / non-stock). The list shows the state plus the minimum stock. While the product is being counted (`countingOpname: { id, number }` on `GET /v1/products/:id`, PRO-106) the form locks both choices and the base unit, explains why and links to the count; the service also refuses the change with 409. Nothing else about the product is locked (name, price and the like stay editable by design).
- Categories and units can be created, edited and deleted from their own pages.
- Products, categories and units use menu `JP-PRDCT` for import permissions: create for preview/commit and read for template download. Successful commits invalidate product, category and unit queries.
- Section switches: a product can be sold, bought and stock tracked independently, but at least one of sold / bought must stay on. When a section is off, its price, account and tax are not sent. New products default to sold and bought, not tracked.
- Prices must be above 0 while their section is on (`priceError`; the form rejects 0 and negatives). Required while a section is on: selling price, sales account and receivable account (sales); buying price and purchase account (purchasing); inventory account (inventory). Name and category are always required. SKU is generated by the API when empty.
- API references to accounts and taxes may be an id or an embedded object; the mapper reduces them to ids and the detail page resolves them to labels (`resolveAccountLabel`, `resolveTaxLabel`), falling back to the raw id, then to "not set" / "tax free".
- Images: up to 2 MB, one file, image MIME types.
- Prices are display-formatted only (`formatPrice`: IDR, at most 2 decimals, `—` for missing). Values are sent to the API exactly as typed.

## PRO-186 imported price units

The API can return `buyingInfo.unit` and `sellingInfo.unit` independently from top-level `unit` (stock/base unit). The mapper retains their labels and ids. List and detail prices use the unit of their own buying/selling section; stock information keeps the base unit. Only older records without a transaction unit fall back to the base label. An unpopulated transaction unit id must not be replaced with a different base-unit label. This is display mapping: neither prices nor stock quantities are converted.

## Known service behavior

`GET /v1/products` keeps deleted products in `pagination.total` (checked 2026-11-07: 59 reported, 56 rows). The rows are right, so a deleted product leaves the table but the counts do not drop. The frontend corrects this in `productApi.ts` (a page that is not full gives the exact total; `fetchAllProducts` counts rows) and `ProductsPage` uses that count when no search is active. Ask the backend to exclude deleted products from `total`; the workaround is then harmless.

## Product tags (PRO-208)

Products carry any number of the transaction tags managed in Settings. Create and update send the multipart field `tags` as a JSON array of **names**; the service creates unknown names, and a name confirmed in the field (Enter, comma, add button) is also sent to `POST /v1/tags` at once (settings right needed; otherwise it is created on save), `[]` removes all, and leaving the field out keeps the old ones (the form always sends it). Responses return `tags: [{id, name, color}]`. Names are trimmed, split on commas, at most 40 characters and one per name regardless of case (`domain/productTags`). The list filter lives in the URL as repeated `tag`; ids of deleted tags are dropped. Tags only group products: they are not copied into invoices or journals.

## Money

No amount arithmetic exists in this module, so `@/lib/money` is not used. Rounding policy for sub-cent values: none. A price such as `10.999` is sent unchanged to the API and only the display rounds it (`formatPrice` shows `Rp 11`); `toMinor` is not applied because it would reject more than two decimals and change what the form accepts today.

## State

- Server data: TanStack Query (`productKeys` in `useProductQueries`; query keys unchanged). Saving or deleting invalidates `['products']`; creating or deleting a category or unit also invalidates its own list.
- URL state: the product list's `search`, `tag`, `page` and `limit` live in the query string (`useProductListParams`, history entries replaced). The list passes its query string to the detail page in router state, so Back and delete return to the same search and page; a detail opened directly goes to the plain list.
- Local state: modal targets live in the list page; the form uses Mantine form state.

## i18n

Namespace `products` (`id` primary, `en`) in `src/i18n/locales/{id,en}/products.ts`; `src/i18n/locales/products.test.ts` checks identical keys, placeholders and no empty values. Notification texts in the hooks use the imperative `t` from `@/i18n`; form validation messages are resolved when validation runs, so they follow the current language.

## Known gaps

- Pages only know the API through query hooks, but `infrastructure/productApi.ts` is still a flat file of functions (no repository port; there is only one implementation).
- Server-side validation messages come back from the API in whatever language it uses.
- `Sale` imports `fetchProducts` / `fetchTaxes` through this module's `index.ts`, which also loads the product pages; fine today, move them to a thinner entry when Sale is migrated.
- The "System ID (MongoDB)" label and the tax/account placeholder wording are carried over as is.
