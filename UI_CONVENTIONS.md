# KAP Client — Core 2.0 UI Conventions (Phases 4–12)

Use this guide on every page and component migration so visuals, responsiveness, and tokens stay uniform.

---

## 1. Design Tokens (Never Hardcode Legacy Tailwind Greys/Slates)
- **Surfaces:** `bg-b-surface1` (canvas), `bg-b-surface2` (cards, inputs, modals), `bg-b-depth2` (tab trays, table heads), `bg-b-pop` / `bg-b-highlight` (active/hover states).
- **Text:** `text-t-primary`, `text-t-secondary`, `text-t-tertiary`, `text-[var(--accent-text)]` (Brand Blue).
- **Borders & Shadows:** `border-s-subtle`, `border-s-stroke2`, `border-s-highlight`, `border-s-focus`, `shadow-widget`, `shadow-dropdown`.
- **Forbidden Classes in Migrated Files:** `bg-white`, `dark:bg-slate-*`, `dark:bg-gray-*`, `indigo-*`, `violet-*`, raw `<svg>` icon paths, and UI emojis.
- **Accent Lock:** KAP Brand Blue (`#0B4D94` light / `#4C94E8` dark). Do not add accent pickers.

---

## 2. Which Component to Use

| Need | Component | Import From |
|---|---|---|
| Top of page (header bar) | `usePageHeader({ title, backTo, exportOptions, primaryAction, onRefresh })` (no in-page `<PageHeader>` title blocks!) | `context/headerContext` |
| Surface container | `Card` (`noPadding` when wrapping `TableHeader` + `DataTable`) | `components/ui` |
| Buttons | `Button` (`primary`, `white`, `stroke`, `gray`, `ghost`, `danger`, `success`; `xs`–`lg`; `loading`) | `components/ui` |
| Status pill | `Label` (`green`, `yellow`, `red`, `blue`, `gray`) | `components/ui` |
| Inputs / Select | `Field` (pill input / rounded textarea), `Select` (portaled), `Checkbox`, `Switch` | `components/ui` |
| Forms / Editors | `SlideOverModal` (desktop drawer) or `BottomSheet` (mobile/filters) | `components/ui` |
| Confirmations | `ConfirmModal` (NEVER `window.confirm` or `alert`) | `components/ui` |
| Feedback | `useToast()` (`toast.success`, `toast.error`, `toast.warning`, `toast.info`) | `components/shared/toastContext` |
| Notices | `AlertBox` (`info`, `success`, `warning`, `danger`) | `components/shared/AlertBox` |
| KPI Strips | `StatStrip` (2–4 col horizontal), `StatCardWithoutChart`, `StatCardWithChart` | `components/shared/*` |
| Tabs / Ranges | `ResponsiveTabs` (icon-only `< md`), `SegmentedControl` (pill ranges/filters) | `components/shared/*` |
| Search & Filters | `FilterToolbar`, `SearchBar`, `FilterDropdown` | `components/shared/*` |
| Tables & Cards | `TableHeader` + `DataTable` (always supply `renderMobileCard` for `< md`) + `Pagination` | `components/shared/*` |
| Charts | `TelemetryAreaChart`, `ComparisonBarChart`, `TrendLineChart`, `AllocationDonutChart`, `CoreChartTooltip` (`--chart-1..8`) | `components/shared/Charts` |
| Loaders | `SkeletonCard`, `SkeletonTable`, `Spinner`, `BrandPulseLoader` | `components/ui` / `shared/Loaders` |

---

## 3. Icons (`HugeIcon` & `IconBadge`)
- Always import verified icons from `@hugeicons/core-free-icons` and render via `<HugeIcon icon={...} />` or `<IconBadge icon={...} variant="..." />` from `components/icons/HugeIcon`.
- Inside `Button` or coloured pills, pass `tone="inherit"` (already handled inside `Button` and `IconBadge`).
- Never hand-draw `<svg>` paths for icons or invent icon names—verify against `node_modules/@hugeicons/core-free-icons/dist/types/index.d.ts`.

---

## 4. Query Params, Splitting & Mobile Rules
- **Query Flags (`?add=1`, `?receive=1`, `?edit=1`):** Read once on mount, open modal/drawer, and delete **only that key** with `setSearchParams(next, { replace: true })` so unrelated params (e.g. `?filter=low`) survive and browser Back never reopens the modal.
- **Large Page Splitting:** Extract **presentational JSX only** into `features/<domain>/components/*.jsx` receiving props; keep all `useState`, `useEffect`, calculations, `service.*` calls, and `OfflineContext` / PDF handlers untouched in the page component.
- **Account & Theme Switcher:** The top-right avatar renders the owner's `ownerImage` (with initials fallback). Light/Dark mode lives strictly inside `ProfileMenu` — never add a standalone theme toggle button in the Header.
- **Sidebar Rules:** Never include Profile, Settings, or Notifications links in the Sidebar (`navConfig.js`). Sidebar uses `PanelLeftCloseIcon`/`PanelLeftOpenIcon` toggle icons and `.no-scrollbar` invisible scrolling.
- **Dynamic Header & Full Width:** Dashboard keeps its overview/search/shortcut header; all other pages use `usePageHeader(...)` for title, Export dropdown (PDF/Excel), Primary Action, and optional Refresh. Never add duplicate in-page `<PageHeader>` title/subtitle blocks, `"Filters"` card headers, or `maxWidthClass="max-w-*"` caps on `<ContentArea>`.
- **Mobile First (`< 768px` / `< 1024px`):**
  - Header and Sidebar are unfixed on `< 1024px`; **only** the 5-slot `MobileBottomBar` (Dashboard, More, Raised `+ New Sale` FAB, Notifications, Owner Profile) stays fixed on scroll.
  - Every `DataTable` must provide `renderMobileCard` so tables stack cleanly on phones.
  - Sticky form action bars (`ProductNew`, `ProductEdit`, `SaleEdit`) sit above the bottom bar (`sticky bottom-22 lg:static pb-safe`).
  - No horizontal overflow (`scrollWidth <= innerWidth` at `360px`–`1440px`).

---

## 5. Verification Before Every Commit
1. `npm run build` passes (`exit 0`).
2. `check-eslint-diff.js` reports `0` regressions (`0` errors/warnings in new files).
3. Hugeicons type check reports `0` invalid icons.
4. Guardrail `git diff ui-phase-0` is empty.
5. `route-sweep.mjs` passes at `375px`, `768px`, `1440px` in Light & Dark.
