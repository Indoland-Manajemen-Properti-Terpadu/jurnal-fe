# UI Guidelines

Product vision, UX rules and page layouts for every screen. Tokens, typography, colors and CSS variables are in [design-system.md](design-system.md); translations are in [i18n.md](i18n.md).

## Product vision: user-friendly accounting for non-accountants

The primary mission of Jurnal Proapps is to **demystify accounting and create an extraordinarily approachable, intuitive, and anxiety-free accounting system**.

Traditional accounting software and legacy desktop ledgers are notorious for being rigid, confusing, jargon-heavy, and intimidating to business owners, operators, and staff who are skeptical of complex financial systems.

**Strict Rule: Brand Neutrality & Zero Competitor Mentions**:

- NEVER mention or refer to any competitor product or company by name anywhere in the codebase, UI, landing pages, marketing copy, comparison matrices, educational resources, tooltips, or agent communications.
- ALWAYS use neutral, professional, generic terms such as "Software Akuntansi Konvensional" / "Conventional Accounting Software", "Software Akuntansi Umum" / "Generalist Systems", or "Sistem Pembukuan Standar".

**Our Core Value Proposition**:

1. **Accounting Without Fear**: Every screen must provide clarity, psychological safety, and clear direction. Users should never feel lost, confused, or worried that a single click might break their company's books.
2. **Instant Cognitive Clarity**: Demystify complex concepts (such as double-entry, contra accounts, depreciation, normal balances) through real-world examples, contextual tooltips, and interactive guidance cards.
3. **Prevention Over Punishment (Poka-Yoke)**: Make invalid states difficult or impossible to enter. Show live balance meters, difference indicators, and real-time verification checklists rather than punishing users with cryptic error dialogs after submission.
4. **Delightful & Modern Polish**: Maintain clean visual hierarchy, generous whitespace, crisp cards, legible typography, and seamless ergonomics (Laws of Design: Proximity, Common Region, Visual Hierarchy, Fitts's Law).

Any agent working on this codebase MUST treat UI/UX not as an afterthought, but as a core functional requirement equal in importance to accounting mathematical correctness.

## UI and accessibility

- Use React 18, Mantine 8, the existing custom Tailwind setup, and the repository's theme tokens. Do not use Mantine v9 APIs or invent a parallel design system.
- Use the [Jurnal ProApps UI reference](https://jurnalproapps.vercel.app) as the canonical visual and interaction source. Before every implementation or fix, inspect the matching screen or flow, including shared navigation or layout when affected:
  - **No login required**: the Vercel reference is publicly accessible without authentication.
  - **Navigate by menu, not by URL/routes**: route paths differ between `https://jurnalproapps.vercel.app` and this repository, while the sidebar/menu structure matches. Always navigate manually through the UI menus rather than guessing or opening routes directly.
  - **Switch roles via the footer**: when a screen or permission depends on user role, use the **"Lihat sebagai"** selector in the footer to inspect each relevant role's view and access.
- Match the reference screen's page structure, hierarchy, controls, interaction states, UX flow, and responsive behavior. A screen in the reference takes precedence over the generic page layout standards below when they differ.
- **Keep existing `jurnal-fe` theme tokens and architecture**: keep using the tokens in `src/theme/tokens/` (primary `#053079`, secondary `#09B2FF`, Figtree, Mantine v8), shared components, and accounting rules. Do not invent one-off styling or parallel tokens; if an approved change genuinely requires modifying a shared token, follow [design-token-change](agents/workflows/design-token-change.md).
- **Adjust `i18n` copy when needed**: update `src/i18n/locales/{id,en}/` (following [i18n.md](i18n.md)) so labels, headings, and helper text match the reference wording cleanly in both Bahasa Indonesia and English.
- **UI vs. backend contract mismatches**: data payloads, validations, statuses, and accounting behavior must always follow the real backend API contract. If the reference shows fields, filters, statuses, or actions that are missing or differ in the backend, do not fabricate dummy behavior or break the contract—confirm with the user first or mention the relevant team member on Jira (**Raga** for UI/UX, PM, QA; **Aldi** & **Zaki** for Backend, with **Zaki** also handling Frontend).
- **Post-implementation visual comparison**: after implementing or fixing a UI change, compare the rendered local app against the matching screen (and role, if applicable) on `https://jurnalproapps.vercel.app` whenever a local dev server/browser check is available; otherwise state plainly that visual comparison was not run.
- Do not use Figma or other design artifacts as the product UI source for this repository. If the reference is unavailable or has no matching screen, state that limitation, use the closest existing app pattern where appropriate, and do not claim visual verification or invent a new design.
- Use the brand tokens defined in `src/theme/tokens/` (see [design-system.md](design-system.md) for every token and the styling rules): primary `#053079` and secondary `#09B2FF`. Their Mantine shades are derived in the same theme palette; reference `primary` and `secondary` tokens instead of hardcoding hex values in components. Keep semantic feedback colors separate from brand colors (for example, success green and error red).
- Preserve the project's Figtree typography. Use Phosphor icons with `weight="duotone"` in the app shell and Tabler icons in general content, following the established component patterns.
- Preserve the established app-shell navigation behavior; on desktop, the collapsed sidebar uses the existing icon-rail pattern unless the requested product change explicitly alters it.
- Keep styling with the established CSS Modules, Mantine `classNames`, and configured Tailwind patterns. Confirm a Mantine API against the installed v8 version rather than copying examples from another major version.
- Number fields use `NumberInput` from `src/components/NumberInput`, never Mantine's own: that one reads a typed `10.000` as 10 and hands forms text such as `-`. Set `thousandSeparator` and `decimalSeparator` for money and quantities. Percentages leave `thousandSeparator` out, so both `2,5` and `2.5` work. `decimalScale={0}` refuses digits after the comma.
- Interactive controls need an accessible name, keyboard behavior, visible focus, and a meaningful loading/disabled state where applicable. Data views must handle loading, empty, error, and populated states.
- Master module list and category tabs must follow consistent pill navigation: `<Tabs color="primary" variant="pills" radius="md">` with `leftSection` icons on each tab inside a top `<Paper withBorder radius="lg" p="md">`, positioned above the search bar and data table. Do not use default underline tabs for primary master data navigation.
- Empty State Consistency: Tables and list views MUST NOT unmount the table shell or replace the data frame with disparate raw boxes when filtered or empty. Render the standard `<EmptyState>` component inside `<Table.Tbody><Table.Tr><Table.Td colSpan={...}>` (or the unified table container) so that headers, borders, and pagination structures remain stable. The empty state must feature an informative soft-themed icon orb, concise bold title, descriptive instruction text, and an actionable CTA button where relevant (e.g. "Buat Data Baru").
- **Canonical Feature Page Layout Standard**:
  Use the following layouts as defaults, not decorative checklists. Choose the smallest composition that supports the page's actual decisions and tasks. A page may omit KPI strips, sidebars, guide cards, or tabs when they do not add decision value; visual consistency comes from shared tokens, components, spacing, and interaction behavior rather than repeating every region.

  **Standard A: Listing & Master Data Pages (Kontak, Produk, Daftar Akun, Persetujuan Perubahan)**:
  1. **Page Wrapper**: `<AppShellLayout><Box p={{ base: 'md', sm: 'xl' }}><Stack gap="lg">`. Never wrap pages in inconsistent full-width banner wrappers or divergent background boxes.
  2. **Navigation Registration**: Add the page to `src/components/Navbar/navigationRegistry.ts` (a sidebar entry, or `extraTitles` for a form or detail page) so the sidebar, the active state and the top bar breadcrumb show the proper group and title, preventing fallback to generic "PROAPPS / Jurnal". Navigation rules: one place per task (do not repeat a sidebar destination in a page menu); a sub-menu item is a page of its own, never a tab of the parent page (tabs are only filters of one list); sub-menu items use an icon, not a dot; the sidebar shows no status badges. A module that is not built yet still gets a page: render the shared `PlannedModulePage` (`src/components/PlannedModule`, copy in the `plannedModules` namespace) so every menu opens a real route with the shared header; a screen that shows sample figures opens with `PrototypeNotice`.
  3. **Module Header**: Prefer the canonical `<ModuleHeader>` (`src/components/ModuleHeader/ModuleHeader.tsx`) with a bold title, concise description, and right-aligned actions. Use at most one visually primary CTA in the header. Gradient icons and multiple equal-weight buttons are optional and must not compete with the page's main task.
  4. **Decision Metrics**: Add a KPI grid only when each metric changes a user decision. Prefer one cohesive balance/summary surface when values form a single equation or accountability model. Do not repeat the same value across cards, progress bars, badges, and tables.
  5. **Main Content Container**: Wrap tabs, search filter, and data table inside a single unified `<Paper withBorder radius="lg" p="md" bg="white">`.

  **Standard B: Form & Transaction Pages (Tambah Akun, Tambah Transaksi Jurnal, Form Entri)**:
  1. **Page Wrapper & Header**: Same canonical `<AppShellLayout><Box p={{ base: 'md', sm: 'xl' }}><Stack gap="lg">` and `<ModuleHeader>` featuring title, description, and return button (`leftSection={<IconArrowLeft size={16} />}`).
  2. **Top Metrics / Balance Strip**: Use a balance or validation summary only when it helps prevent an error or explains the transaction's effect. Four cards are not a default requirement.
  3. **Responsive Main / Supporting Content Split (`<Grid gutter="lg" align="flex-start">`)**:
     - **Left Column (`span={{ base: 12, lg: 8 }}`)**:
       - Structured into semantic Mantine `Paper` cards (`withBorder radius="md" p="lg" bg="white" shadow="xs"`).
       - Each card starts with a theme icon orb (size 36, light variant), bold 15px section title, and 12px dimmed subtitle (Law of Common Region).
       - Contextual form fields, modern segmented/radio cards for choices, clear placeholders, and instant error feedback.
     - **Right Column (`span={{ base: 12, lg: 4 }}`), when supporting content is necessary**:
       - Optional sticky sidebar (`pos="sticky" top={20}`) containing only content needed during the task:
         - **Interactive Live Preview or Verification Checklist Card**: Live representation of what is being created (e.g. `AccountPreviewCard` with normal balance calculation, or `JournalValidationCard` with real-time pass/fail checks).
         - **Accounting Standards & Tips Card**: Use progressive disclosure for practical rules; do not keep a permanent guide open beside a familiar workflow.
         - **Sticky Actions Card**: Use only when the form is long enough that the submit action would otherwise become difficult to reach.

  **Standard C: Report Pages (Neraca, Buku Besar, Jurnal Umum and every report of the report center)**:
  1. **Skeleton**: `ReportPageHeader` (title, description, back to the report center, optional page actions such as "Tambah Jurnal"), then one `ReportToolbar` card, then the summary, then the content card. A report page never builds its own filter row, and no page offers a different set of controls.
  2. **One toolbar, always the same controls**: `ReportToolbar` (`@/module/reports`). Row one: the quick periods (Bulan Ini, Bulan Lalu, Kuartal Ini, Tahun Ini, Kustom) on the left; Segarkan, Cetak and Ekspor on the right. Row two: one date-range picker on the left, the page's search (`ReportSearchInput`) and any extra filter (an account select) on the right. There is no "all periods" choice, so a list that used to start without dates starts on this month.
  3. **Dates**: always the one range picker, never the browser's native date input. A position report such as the balance sheet reads the end of the range as its "as of" date.
  4. **Apply**: a quick period applies at once. Editing the dates selects "Kustom" and shows one solid primary **Terapkan** button, which hides again once the report shows those dates. It is the only filled button in the toolbar; every other toolbar control is `default`.
  5. **Controls share one size** (`sm`) so inputs, buttons and icon buttons line up. Cetak and Ekspor are disabled while there is no data. A report whose API has no export leaves `onExport` out and the menu does not show.
  6. **Expandable rows**: the chevron comes first, as in the general journal. What opens stays inside the same bordered table, as a tinted band under its row; it is never a separate card below the table.
  7. **States**: loading uses skeletons, a failure uses the alert with a retry, and an empty result keeps the frame and shows `EmptyState`.
  8. **Wide figure tables** (the trial balance): the bordered frame itself scrolls sideways (`overflow-x: auto`, not a nested scroll area, so a sticky column works), the account column stays in view (the page scrolls down, the table has no fixed height), column groups get a title row above Debit and Kredit with a firm vertical line between groups and a soft one between Debit and Kredit, an empty side shows a muted `0` so every account has a figure in every column (the Selisih row of a group the server gives no difference for is the one blank), account names wrap in full (never an ellipsis), and Total and Selisih are plain rows that close the table (not frozen).

- **Calm Financial Interface Rules**:
  1. **One Primary Action per Region**: A header, panel, or modal must not present multiple filled or gradient actions with equal visual weight. Secondary operations belong in default/light buttons, a menu, or the relevant task tab.
  2. **Color Budget**: Brand blue and neutral surfaces dominate. Green, amber, and red communicate real success, warning, and failure states only. A normal expense is not an error and must not be rendered red by default.
  3. **Progressive Disclosure**: Put journal previews, accounting education, and advanced configuration behind contextual disclosure unless they are required to complete or verify the current task.
  4. **Financial Event Integrity**: A displayed balance or status changes only after the domain event that legally and operationally causes it. Submission or approval must not imitate payment, posting, settlement, or disbursement.
  5. **Single Navigation Owner**: Nested routes must resolve to one active navigation item using an explicit route hierarchy or most-specific match. Never allow both a parent and sibling leaf to render as selected.
  6. **Responsive Priority, Not Card Stacking**: On small screens preserve the current balance, primary action, status, and task list first. Hide, collapse, or defer supporting explanations instead of merely stacking every desktop card.
  7. **No Fabricated Defaults**: Production forms must not silently submit invented people, receipts, attachments, account numbers, denominations, or financial values. Defaults must be user-authored, contract-derived, or visibly marked example data.

- **The 6 Golden Rules of Accounting UI/UX (Mandatory for Every Agent)**:
  1. **Demystification & In-Context Guidance (Law of Clarity)**: Never present raw accounting jargon without an intuitive explanation and concrete real-world examples. Always provide helper tips or accordion guides.
  2. **Instant Cause-and-Effect Feedback**: Users must see the exact financial effect of their input in real-time (normal balance position, debit vs credit balance, difference badges).
  3. **Poka-Yoke (Mistake-Proofing by Design)**: Prevent impossible financial states in the UI (e.g. mutual exclusion of debit/credit on the same row, auto-suggesting valid account codes, disabling submit with clear tooltips until double-entry balance is achieved).
  4. **Psychological Safety for Skeptics**: Replace feelings of anxiety and headache with reassuring, clean, calm design—clear badges, celebratory "Siap Dibukukan" checks, and generous whitespace.
  5. **Warm, Polite, & Actionable Copy (Bilingual)**: Use clear, professional Bahasa Indonesia as primary, and standard international English as secondary. Never display raw technical error codes, stack traces, or unformatted API responses.
  6. **Coherent Structure**: Never create random bespoke full-screen wrappers, floating bottom bars, or conflicting tab systems. Start from Standard A or B, then omit regions that do not serve the workflow while preserving shared shell, spacing, and component behavior.

- Do not fabricate product claims, accounting data, user identities, or API results in production UI.

## Design references

- Canonical UI/UX reference: [https://jurnalproapps.vercel.app](https://jurnalproapps.vercel.app) (no login; navigate via menus instead of routes/URLs; switch roles with **"Lihat sebagai"** in the footer). Treat its matching screens as the clone to follow for page composition, layout, and UX flow.
- Implementation sources: `src/theme/` (tokens, Mantine theme, CSS variables), `src/styles/` (global CSS, fonts), documented in [design-system.md](design-system.md), and `src/i18n/` ([i18n.md](i18n.md)). These govern tokens and localization when implementing the reference design in this repository.
