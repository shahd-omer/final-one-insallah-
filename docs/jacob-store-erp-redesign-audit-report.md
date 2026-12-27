# Jacob Store ERP — Frontend Redesign & Alignment Audit Report

## 1. Executive Summary

This redesign modernizes the existing **Jacob Store ERP** Next.js frontend into a clean, compact, desktop-focused ERP interface while strictly following the **no new features** constraint. No new business modules, pages, API endpoints, database models, or workflows from the functional specification were added.

**Backend source notice:** No backend source code exists in this repository. This workspace contains only the Next.js 16 frontend application, which communicates with an external REST API configured via `NEXT_PUBLIC_API_BASE_URL` using raw JWT `Authorization` headers. All backend/API limitations noted below require server-side changes in the separate backend repository.

---

## 2. Implementation Inventory (Codebase vs. Functional Specification)

### A. Existing Implemented & Partially Implemented Modules

| Module / Feature | Frontend Status | Backend Status (External API) | Action Taken |
| --- | --- | --- | --- |
| Authentication & RBAC (4 roles: `admin`, `inventory-man`, `cashier`, `salesman`) | Implemented | External JWT API (`pos.auth-token` + `pos_session` role cookie) | Redesigned login screen; preserved RBAC rules and auth flow intact |
| Branches Management | Implemented | External REST API | Tightened table density, icon controls, and empty states |
| Branch Inventory | Implemented | External REST API | Converted status pills to crisp bordered `rounded-md` status labels |
| Products & Product Types (tabbed) | Implemented | External REST API | Tightened filter bar, row padding, monospace serial numbers, and empty states |
| Inventory / Central Stock | Implemented | External REST API | Fixed oversized `text-[1rem]` serial cell, converted status pills to `StatusLabel`, applied `font-mono tabular-nums`, tightened density |
| Stock History | Implemented | External REST API | Standardized empty state icon container |
| Stock Transfers | Implemented | External REST API | Compacted filters, tightened table density, applied `font-mono tabular-nums` to quantities |
| Suppliers | Implemented | External REST API | Tightened table density, applied `font-mono tabular-nums` to phone numbers |
| Supplier Transactions / Deposits | Implemented | External REST API | Standardized empty state icon container |
| Employees & Session History | Implemented | External REST API | Compacted filter selects, converted status pills to `StatusLabel`, tightened table density |
| Sales Management / Receipts | Implemented (with known backend limits) | External REST API | Applied `PageHeader`, replaced count/status pills with tabular metadata and `StatusLabel`, tightened table density, applied `font-mono tabular-nums` |
| Cashier Dashboard & POS Create-Sale Workflow | Partial (summary KPI cards hidden via `SHOW_CASHIER_SUMMARY_CARDS = false`; receipts & branch supply are live) | External REST API | Applied `PageHeader`, tightened `CashierReceiptsTable`, **fixed `onSaleComplete`** to refresh real receipts and branch supply totals after a sale completes |
| Wallets (Wallets, Wallet Types, Transactions) | Implemented | External REST API | Removed duplicate inner padding (`p-4 sm:p-6 lg:p-8` duplicated `AppShell`), aligned header typography to `type-page-title` |
| Expenses & Deferred Expenses | Implemented | External REST API | Applied `PageHeader`, tightened table density, applied `font-mono tabular-nums` to currency cells |
| Bilingual EN/AR, RTL/LTR, Light/Dark Themes, EGP Currency | Implemented | N/A | Preserved strictly (`IBM Plex Sans Arabic`, `latn` numerals, `Africa/Cairo` timezone, Tailwind v4 `@custom-variant dark`) |

### B. Unimplemented Specification Modules (Excluded — Not Built)

The following items appear in `Jacob-Store-ERP-Functional-Specification-EN.md` but are **not implemented** in this codebase and were intentionally **left out**:

- Sales Dashboard (`/sales/dashboard`) — dead placeholder link removed from sidebar
- Clients / Customer Profiles (`/clients`) — dead placeholder link removed from sidebar
- Maintenance / Repairs & Spare Parts (`/maintenance`) — dead placeholder link removed from sidebar
- 3-Level Item Hierarchy
- Serialized IMEI Tracking
- Credit Sales & Receivables
- Installments
- Cash Drawers & End-of-Day Closing
- Stocktaking
- Attendance & Shifts
- Barcodes & Labels
- Partnerships
- Website Integration
- Audit Trail & Backups
- Offline Sync
- E-Invoicing & VAT
- Delivery & COD
- Excel / PDF Exports

*(Note: The catch-all `[...slug]/page.tsx` placeholder route and `rbac.ts` definitions remain intact so existing route guards do not break if navigated to directly.)*

---

## 3. Frontend Redesign Summary

1. **Design System & Typography (`src/app/globals.css`, `src/app/[locale]/layout.tsx`)**
   - Removed the broken global `+5px` font-size overrides that caused oversized text across the application.
   - Replaced Geist font tokens with **Plus Jakarta Sans** (Latin UI), **IBM Plex Sans Arabic** (Arabic RTL priority), and **IBM Plex Mono** (IDs, serial numbers, receipt numbers, and numeric columns).
   - Refined light/dark slate & indigo tokens, tightened `--radius` to `0.5rem`, and ensured crisp `tabular-nums` alignment.
2. **Core UI Primitives (`src/components/ui/{card,input,badge}.tsx`)**
   - Flattened cards to hairline borders without heavy shadows.
   - Compacted inputs to `h-9` for higher desktop ERP information density.
   - Converted `Badge` from `rounded-full` pill styling to crisp bordered `rounded-md` labels.
3. **Reusable ERP Layout & Table Primitives (new shared UI helpers)**
   - `src/components/layout/page-header.tsx`: Unified `PageHeader` with title, optional meta count, description, and right-aligned actions slot.
   - `src/components/layout/data-table-primitives.tsx`: Unified `StatusLabel`, `TableToolbar`, `TableEmptyState`, and `TablePagination`.
4. **Navigation Shell & Login Screen**
   - `src/config/navigation.ts`: Removed 3 dead placeholder links (`/sales/dashboard`, `/clients`, `/maintenance`) and the now-empty `customers` and `maintenance` groups.
   - `src/components/layout/app-sidebar.tsx`: Tightened to `w-60` expanded / `w-16` collapsed, replaced uppercase tracked group headers with quiet sentence-case labels, refined active state contrast.
   - `src/components/layout/app-header.tsx`: Compacted to `h-14`, moved breadcrumbs inline on desktop, switched user avatar to crisp `rounded-md` initials box, and removed dead unwired controls.
   - `src/components/layout/breadcrumbs.tsx` & `app-shell.tsx`: Compacted spacing and preserved RTL chevron mirroring.
   - `src/features/auth/components/login-page.tsx`: Redesigned to a balanced, hairline-bordered executive ERP login layout.
   - `src/app/[locale]/(app)/access-denied/page.tsx`: Aligned container and icon treatment to the ERP design system.
5. **Module Table & Header Alignment**
   - Applied consistent compact row density (`py-2.5 px-4`), muted `text-xs` table headers, `size-8` icon buttons, `rounded-lg` empty-state icon containers, `StatusLabel` status tags, and `font-mono tabular-nums` on numbers, prices, receipt references, phone numbers, and serial numbers across all existing implemented tables.

---

## 4. Bugs & Issues Fixed

1. **Oversized typography scale:** Fixed `globals.css` overriding Tailwind `--text-*` variables and `body` size with `+ 5px`.
2. **Dead header menu buttons:** Removed two unwired `Profile` and `Settings` buttons in `src/components/layout/app-header.tsx` that had no `onClick` handlers.
3. **Cashier receipts not refreshing after sale:** Updated `onSaleComplete` in `src/features/dashboard/components/cashier-dashboard.tsx` to reset to page 1 and trigger live reloads of both the receipts list and branch supply totals.
4. **Dead placeholder sidebar links:** Removed `/sales/dashboard`, `/clients`, and `/maintenance` from `src/config/navigation.ts` (they previously rendered `PagePlaceholder`).
5. **Oversized serial numbers in inventory table:** Changed `text-[1rem]` to `text-xs` in `src/features/inventory/components/stock-table.tsx`.
6. **Duplicate padding on Wallets page:** Removed redundant `p-4 sm:p-6 lg:p-8` from `src/features/wallets/components/wallets-management.tsx` (already padded by `AppShell`'s `<main>`).
7. **Missing imported repository files (Turn 1 migration):** Restored 6 missing modules required for `next build` and TypeScript compilation (`branch-dashboard-api-service.ts`, `branch-supplies-history.tsx`, `branch-stock-transfer-history.tsx`, `deferred-expenses-section.tsx`, `employee-session.ts`, `employee-session-sections.tsx`).

---

## 5. Known External Backend Limitations (Unchanged — No Backend Source in Repo)

From `docs/sales-operations-integration-report.md` and code inspection:

- **Receipt search** (`GET /sales/receipts/search?receiptNumber=...`) performs exact, case-sensitive matching only and does not scope lookups to the authenticated user's branch; therefore frontend search remains admin-only.
- **Receipt list date bounds** (`dateFrom`, `dateTo`) are sent as date-only strings; backend handling of upper-bound timestamps should be verified server-side.
- **Receipt details endpoint** omits line-item serial-number snapshots.
- **Receipt delete** is scoped server-side to the authenticated admin's branch, even though admins can list receipts across all branches.
- **Receipt PATCH** requires a valid `branchId` regardless of which field is being edited.
- **Live API configuration:** Requires `NEXT_PUBLIC_API_BASE_URL` (pointing to the `/api/v1` base URL) to be configured in the runtime environment. Live end-to-end API testing was not performed because no backend server/credentials are present in this workspace.
- **Pre-existing ESLint config omission:** The imported GitHub repository does not include an `eslint.config.(js|mjs|cjs)` file, so `npm run lint` exits with code 2 under ESLint v9.

---

## 6. Verification Checklist

- TypeScript type-check (`npx tsc --noEmit`)
- Production Next.js build (`compile_applet` / `npm run build`)
- Lint check (`lint_applet` — reports pre-existing missing ESLint config)
- Dev server restart (`restart_dev_server`)
