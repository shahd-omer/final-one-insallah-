# Jacob Store ERP — Functional Specification

**English functional edition**  
**Source:** Jacob Store ERP Master Document, Arabic, Version 1.0 (26 December 2026)  
**Business:** Jacob Store — Al-Asafra, Alexandria, Egypt  
**Branches:** Palm Hills; Al-Safa and Al-Marwa; in front of Nile Hospital  
**Document purpose:** A consolidated, developer-facing specification organized by business functionality.

> **Document organization note:** The source combines requirements, screen specifications, data models, design guidance, installment details, and sales/invoice workflows. This edition reorganizes that material by functionality so that each business capability can be implemented and tested as a coherent unit. Original requirement codes and technical identifiers are retained wherever available. Where a requirement refers to a shared rule, the shared rule is stated once and referenced by its original ID.

---

## Table of Contents

- [1. Product and System Overview](#1-product-and-system-overview)
- [2. Global Rules and Architecture](#2-global-rules-and-architecture)
- [3. Branch Management](#3-branch-management)
- [4. Inventory and Product Catalog](#4-inventory-and-product-catalog)
- [5. Inter-Branch Transfers](#5-inter-branch-transfers)
- [6. Point of Sale and Sales](#6-point-of-sale-and-sales)
- [7. Purchasing and Suppliers](#7-purchasing-and-suppliers)
- [8. Credit Sales and Receivables](#8-credit-sales-and-receivables)
- [9. Installment Sales](#9-installment-sales)
- [10. Repair and Spare Parts](#10-repair-and-spare-parts)
- [11. Digital Wallets and Transfers](#11-digital-wallets-and-transfers)
- [12. Cash Drawers and End-of-Day Closing](#12-cash-drawers-and-end-of-day-closing)
- [13. Branch Stocktaking](#13-branch-stocktaking)
- [14. Customer Profiles](#14-customer-profiles)
- [15. Reports, Roles, and Permissions](#15-reports-roles-and-permissions)
- [16. Employees, Attendance, and Shifts](#16-employees-attendance-and-shifts)
- [17. Barcodes and Labels](#17-barcodes-and-labels)
- [18. Expenses and Other Income](#18-expenses-and-other-income)
- [19. Partnerships and Profit Distribution](#19-partnerships-and-profit-distribution)
- [20. Website Integration](#20-website-integration)
- [21. Operations, Audit, and Backups](#21-operations-audit-and-backups)
- [22. Offline Operation and Synchronization](#22-offline-operation-and-synchronization)
- [23. E-Invoicing and VAT](#23-e-invoicing-and-vat)
- [24. Delivery and Cash on Delivery](#24-delivery-and-cash-on-delivery)
- [25. Mobile and Desktop Experience](#25-mobile-and-desktop-experience)
- [26. Screens and Data Model](#26-screens-and-data-model)
- [27. Design System](#27-design-system)
- [28. Sales, Purchase, and Invoice Workflows](#28-sales-purchase-and-invoice-workflows)
- [29. Implementation Roadmap](#29-implementation-roadmap)
- [30. Migration, Pilot, and Training](#30-migration-pilot-and-training)
- [31. Delivery and Acceptance Principles](#31-delivery-and-acceptance-principles)

---

# 1. Product and System Overview

Jacob Store ERP is a single integrated ERP/POS platform serving the company's three branches. It must connect inventory, sales, purchasing, credit sales, repairs, digital wallets, cash drawers, stocktaking, attendance, reporting, and the public website.

### 1.1 Business activities in scope

- Sale of new and used mobile phones.
- Sale of accessories.
- Sale of vape products and gaming products.
- Repair center operations, including device collection from customers' homes.
- Delivery within Alexandria with cash on delivery.
- Centralized management of the three branches.

### 1.2 Core operating model

- One ERP application and one shared database.
- One shared product catalog and customer directory.
- Stock, financial movements, and operational transactions are branch-specific.
- Users are assigned to one or more branches.
- The server determines the branch scope of each request; branch filtering must not rely only on the frontend.
- The user interface and business data are Arabic-first and right-to-left (RTL). Technical identifiers in code remain in English.

### 1.3 Existing application status

The source document reviewed an existing demonstration application and identified these gaps:

- Changes were not persisted after refreshing the page.
- The application used mock data and mock product codes.
- New sales could not actually be recorded.
- Branches and warehouses were modeled separately rather than being properly related.
- Transfers displayed a success message without updating source and destination stock.
- Inventory search did not return reliable results.
- Receipt/document numbers could be duplicated.
- Barcode support was missing.
- Reorder alerts used a fixed threshold instead of a configurable product-and-branch threshold.
- Arabic was applied mainly to labels while much of the business data remained in English; some Arabic columns were clipped.
- Excel and PDF exports were missing.
- Purchasing lacked complete supplier balances and supplier invoices.

The repair and wallet screens and the reporting screen were identified as useful foundations to complete, not as proof that the full workflows were already implemented.

**Critical prerequisite:** real database persistence must be completed before any business module can be considered delivered. A successful frontend interaction without a persisted transaction is not acceptance.

---

# 2. Global Rules and Architecture

These rules apply across all modules.

| ID | Rule | Implementation meaning |
|---|---|---|
| R-0.1 | Real persistence | Every create, update, and delete operation must be persisted. Refreshing a page must not restore old data. No mock records or mock identifiers in production. |
| R-0.2 | One database | All modules use the same database and relational foreign keys. Do not create isolated databases for branches or warehouses. |
| R-0.3 | Transaction ownership | Every operational movement must record `branch_id`, `user_id`, and `created_at`. |
| R-0.4 | Ledger-based stock | Stock balances must change through recorded movements (purchase, sale, transfer, count, return, etc.). Users must not directly overwrite stock balances. |
| R-0.5 | Arabic RTL | The application UI and business data support Arabic RTL. No clipped columns or broken layouts in Arabic. Code-level names remain English. |
| R-0.6 | Mobile usability | POS, stocktaking, and receiving workflows must work on an ordinary mobile device used in the shop. |
| R-0.7 | Export | Every list and report must provide Excel and PDF export. |
| R-0.8 | Audit trail | `audit_log` records every update, deletion, discount, and financial movement, including before/after values. |
| R-0.9 | Server-side authorization | The backend must reject unauthorized actions. Hiding a button in the frontend is not security. |
| R-0.10 | Unique document numbering | Each branch has unique sequential document numbers for sales invoices, purchase invoices, transfers, repair orders, credit receipts, stock counts, and shifts. Numbers must never be reused, including after deletion. |

### 2.1 Audit record

The source specifies the following audit information:

- `user_id`
- `action`
- `table_name`
- `record_id`
- `before_json`
- `after_json`
- `created_at`

### 2.2 Financial and inventory integrity

1. A business transaction must update all affected records atomically.
2. A failed transaction must not leave partial stock or financial changes.
3. Reversals should be recorded as compensating movements; historical documents should not simply disappear.
4. Every financial movement must be traceable to its source document and branch.
5. Permissions and limits must be checked by the backend at the moment the operation is submitted.

---

# 3. Branch Management

**Original requirement group:** Unit 1 — Branches (`R-1.x`)

### 3.1 Functional requirements

- **R-1.1 — Shared multi-branch system:** Start with three branch records: Palm Hills, Al-Safa and Al-Marwa, and the branch in front of Nile Hospital. A fourth branch must be addable through settings without code changes.
- **R-1.2 — User-to-branch assignment:** Users are assigned to one or more branches through `user_branches`. A user with no branch assignment must not see branch data.
- **R-1.3 — Automatic branch scope:** Inventory, sales, repairs, drawers, wallets, attendance, and reports must automatically be scoped to the user's assigned branch. The server enforces the filter.
- **R-1.4 — Owner access:** The owner can see all branches and switch between them using a branch selector without signing out.
- **R-1.5 — Warehouse ownership:** `warehouses.branch_id` is mandatory. Every branch has at least one warehouse. A warehouse cannot exist without a branch.
- **R-1.6 — Shared master data:** Products, customers, and the catalog are shared across branches. Branches differ in stock, movements, and money—not in product definitions.
- **R-1.7 — Branch identification:** Lists and reports must clearly identify the branch to which each record belongs. Cross-branch access must follow the user's permissions.

### 3.2 Main data entities

- `branches`
- `user_branches`
- `warehouses`
- User/role records and branch-scoped transaction records.

### 3.3 Acceptance checks

- Create the three initial branches and verify that they appear in branch settings.
- Sign in as a branch user and verify that records from other branches are not accessible through either the UI or direct API requests.
- Sign in as the owner and verify access to all branches and branch switching without a new login.
- Record a sale in one branch and verify that it appears only in that branch's operational records while remaining visible in permitted consolidated reports.
- Verify that a warehouse cannot be created without a valid `branch_id`.

---

# 4. Inventory and Product Catalog

**Original requirement group:** Unit 2 — Inventory (`R-2.x`)

### 4.1 Shared catalog and item hierarchy

- **R-2.1:** `products` is the single source of truth for product definitions across all branches.
- **R-2.2:** The catalog uses a three-level hierarchy:
  1. Item Group
  2. Item Type
  3. Item Name

  Every product must be assigned to a complete path ending at the third level. A product cannot be created directly under an item group.
- **R-2.3:** Inventory screens and reports must filter and aggregate by item group, item type, and item name.

### 4.2 Product tracking types

- **R-2.4 — `serialized`:** Individually tracked units such as new and used phones. Each physical unit has its own `serial_number` or IMEI and is tracked as an individual unit rather than as a simple quantity.
- **R-2.4 — `quantity`:** Counted products such as accessories, chargers, and headphones. These are managed by quantity and do not require serial numbers.

### 4.3 Stock and serial-unit rules

- **R-2.5:** A serialized unit cannot be sold twice. A successful sale changes its status to `sold`. A second sale attempt must return a clear error.
- **R-2.6:** A unified stock screen displays all branches side by side:
  - Quantity-tracked products: `qty_on_hand` for each branch.
  - Serialized products: a list of `serial_number` and `status` per branch, plus the available-unit total.
- **R-2.7:** Every stock change creates a `stock_movements` record containing branch, user, date/time, movement reason, and source document.
- **R-2.8:** `reorder_level` is configured per product and branch. When stock reaches or falls below the threshold, the system raises a dashboard alert and adds the product to a reorder list with a suggested quantity.
- **R-2.9:** Searching by serial number or IMEI returns the unit's full history: supplier, current branch, sale date, customer, and repair orders.
- **R-2.10:** Inventory lists can be exported to Excel and PDF, either branch-specific or consolidated.
- **R-2.11:** Inventory search must work by keyword, product code, serial number, or receipt number.
- **R-2.12:** Slow-moving serialized units appear in a dead-stock list when they have remained unsold longer than `dead_stock_days`. The source suggests a configurable default of 45 or 60 days. The list includes branch, stock-entry date, age in days, and cost, and can be exported to Excel/PDF.

### 4.4 Main data entities

```text
item_tree:
  id, parent_id, level (1/2/3), name_ar, name_en, active

products:
  id, sku, name_ar, name_en, item_tree_id (level 3),
  tracking_type (serialized|quantity), cost_price,
  sale_price, min_sale_price, barcode, active

serial_units:
  id, product_id, serial_number (unique), imei, branch_id,
  status (in_stock|sold|in_repair|returned|damaged),
  supplier_id, purchase_id, acquired_at, sold_at,
  sold_invoice_id, customer_id

stock_levels:
  product_id, branch_id, qty_on_hand

stock_movements:
  id, product_id, branch_id, serial_unit_id, qty,
  direction (in|out),
  reason (purchase|sale|transfer|count|return|adjustment),
  ref_type, ref_id, user_id, created_at

reorder_rules:
  product_id, branch_id, reorder_level
```

### 4.5 Acceptance checks

- Create a hierarchy such as Accessories → Chargers → Type-C Cable. Verify that a product cannot be created without all three levels.
- Create one `quantity` product and one `serialized` product. Verify that the stock screen displays a quantity balance for the first and individual units for the second.
- Receive two similar used phones with different serial numbers. Sell one and verify that the other remains available.
- Attempt to sell the same serial number again; the system must reject it.
- Set a reorder level above the current balance and verify the alert and reorder list.
- Search for a previously sold serial number and verify its supplier, branch, invoice, customer, and repair history.
- Verify that an old unsold serialized unit appears in the dead-stock list and a sold unit does not.

---

# 5. Inter-Branch Transfers

**Original requirement group:** Unit 3 — Transfers (`R-3.x`)

### 5.1 Transfer workflow

1. Select the destination branch.
2. Add products by barcode or search.
3. For quantity products, enter the quantity.
4. For serialized products, select the exact units by serial number.
5. Review and confirm the transfer.

The workflow should require as few steps as practical.

### 5.2 Integrity requirements

- **R-3.1:** Fast transfer creation using the workflow above.
- **R-3.2:** Source deduction and destination addition happen in one database transaction. If any part fails, neither branch's stock changes.
- **R-3.3:** Each transfer has a unique `transfer_id`, sequential document number, and status: `draft`, `completed`, or `cancelled`. Both branches can view the same transfer details, including products, quantities, sender, and receiver.
- **R-3.4:** One transfer produces two stock movements with the same `ref_id`: an `out` movement at the source and an `in` movement at the destination.
- **R-3.5:** Serialized transfers move the exact units. Their branch assignment changes, but their historical identity remains intact.
- **R-3.6:** The system must reject a transfer quantity greater than the source branch's available stock.
- **R-3.7:** Cancelling a completed transfer creates recorded reverse movements. The original transfer document must not be deleted.

### 5.3 Acceptance checks

- Transfer quantity stock and verify that source and destination balances change together.
- Force a failure during transfer and verify that neither balance changes.
- Transfer a serialized unit and verify that its branch changes while its serial history remains available.
- Attempt to transfer more than the available stock and verify rejection.
- Cancel a completed transfer and verify the compensating movements and preserved document history.

---

# 6. Point of Sale and Sales

**Original requirement group:** Unit 4 — Sales and POS; detailed workflow in the sales section.

### 6.1 Preconditions for opening POS

Before the first invoice can be created:

- The cashier must have an open shift.
- The cashier must have a recorded attendance entry for the same branch.
- The relevant cash drawer must have an opening balance of zero, as specified in the source workflow.

If any prerequisite is missing, the POS screen must not open.

### 6.2 Product entry and cart

- Products can be added by barcode or search.
- Serialized products are selected by their exact serial number/IMEI.
- Quantity products allow quantity entry.
- The system must show price, quantity, line total, and invoice total.
- The system must prevent selling unavailable stock.
- The same serialized unit must never be added to a second completed sale.

### 6.3 Pricing, cost, and discounts

- Authorized users can view product cost and profit margin.
- The system enforces the product's `min_sale_price`.
- A line discount can be a percentage or a fixed amount.
- Discounts above the cashier's permitted limit require an authorized approval.
- The server—not just the UI—must enforce discount limits.
- Invoice-level discount and coupon rules must not be combined in a way that violates the source's discount policy.
- A daily discount limit must be enforced; invoices that exceed it are rejected.

### 6.4 Holding and resuming invoices

- The cashier can hold an invoice (F6), serve another customer, and later resume the exact held invoice.
- Resuming must restore the same cart, quantities, and selected details without loss or duplication.

### 6.5 Payment methods

The sales flow supports cash and digital-wallet payment, including split payment where permitted. The detailed source workflow also describes partial cash/wallet payment and credit/installment scenarios. Each payment component must be recorded independently with its own amount and method.

### 6.6 Confirmation and invoice numbering

- Invoice numbering is allocated on confirmation.
- Numbers are sequential per branch and must never be duplicated or reused.
- The confirmation screen shows the amount paid and remaining balance.
- The sale, sale items, payment records, stock movements, and any receivable must be committed consistently.

### 6.7 Main data entities

- `sales`
- `sale_items`
- `sale_payments`
- `stock_movements`
- `customers`
- `serial_units`
- `receivables` where applicable
- `shifts` and drawer-related records.

### 6.8 Acceptance checks

- Verify the POS preconditions: no open shift, missing attendance, or invalid drawer state must prevent POS access.
- Scan a barcode and verify that the correct product is added.
- Sell a serialized product and verify that the exact unit becomes `sold`.
- Attempt to sell an unavailable or already-sold unit and verify rejection.
- Apply a discount within the cashier limit and then exceed the limit; verify the approval/rejection behavior.
- Hold an invoice, serve another customer, and resume the original invoice unchanged.
- Confirm a sale and verify unique invoice numbering, payment records, stock movements, and the confirmation summary.

---

# 7. Purchasing and Suppliers

**Original requirement group:** Unit 5 — Purchasing and Suppliers.

### 7.1 Supplier management

The system must maintain supplier records and supplier balances. Purchases must be associated with the supplier who provided the goods.

### 7.2 Purchase invoices and receiving

- Create a purchase invoice with supplier, branch, items, quantities or serial units, prices/costs, and payment details.
- Receiving stock must create stock movements.
- Serialized products must create individual `serial_units` records with their serial number/IMEI and purchase provenance.
- Quantity products must update the appropriate branch stock balance through movement records.
- Supplier balances must reflect the purchase and subsequent payments.
- Purchase documents must have unique branch-specific sequential numbers.

### 7.3 Used-device purchases from customers

The system must support buying used devices from customers, not only from registered suppliers. The acquired device must be recorded as a serialized unit with its acquisition cost, serial/IMEI, source/customer, branch, and acquisition date.

### 7.4 Main data entities

- `suppliers`
- Purchase header and line-item records
- Supplier payment/balance records
- `serial_units`
- `stock_movements`
- Customer records for used-device acquisitions.

### 7.5 Acceptance checks

- Create a supplier and record a purchase invoice.
- Receive quantity items and verify the branch stock balance and movement history.
- Receive serialized devices and verify each unit's serial/IMEI and supplier/purchase provenance.
- Record a supplier payment and verify the outstanding supplier balance.
- Purchase a used phone from a customer and verify its acquisition record and stock availability.

---

# 8. Credit Sales and Receivables

**Original requirement group:** Unit 6 — Credit Sales (`R-6.x`); sales workflow includes credit-limit checks.

### 8.1 Credit-sale rules

- A customer can have a configured credit limit.
- Before confirming a credit sale, the system calculates the customer's current exposure and remaining available credit.
- The system must display the credit limit and available amount before and after the sale.
- A sale that exceeds the customer's credit limit must be rejected unless the required owner-level approval is granted.
- Credit limits and approval rules must be enforced on the server.
- Credit balances and payments must be traceable to the customer and originating sale.

### 8.2 Receivable collection

- Record collections against customer receivables.
- Each collection must have a receipt/document number and payment method.
- The collection must update the outstanding balance and create the corresponding cash/drawer or wallet movement.
- The system must provide customer-level outstanding balances and aging information.

### 8.3 Main data entities

- `customers`
- `sales`
- `receivables`
- `receivable_payments`
- `cash_movements`
- Drawer and wallet records as applicable.

### 8.4 Acceptance checks

- Create a customer with a credit limit and record a credit sale below the limit.
- Verify the remaining credit before and after the sale.
- Attempt a sale above the limit and verify rejection without approval.
- Repeat with the required owner approval and verify the authorized transaction.
- Record a collection and verify the receivable balance and corresponding financial movement.

---

# 9. Installment Sales

**Original requirement group:** Installment module; POS requirement referenced as `pos-installment` in the sales workflow.

### 9.1 Installment calculation and agreement

- Installment sales use a different price from cash sales.
- The sale records a down payment and installment duration.
- The system calculates the installment increase, monthly installment amount, and payment schedule.
- The installment schedule is generated at the time of sale and must not be silently altered later.
- A printed sales contract is generated from the sale and installment details.

### 9.2 Installment contract

The contract must clearly identify the customer, purchased products, cash/installment pricing basis, down payment, installment duration, installment amount, schedule, and the agreed financial obligations. The printed contract must match the saved transaction.

### 9.3 Collections and overdue installments

- Record installment collections against the correct installment/schedule entry.
- Update paid and remaining amounts.
- Identify overdue installments and customers with overdue balances.
- Preserve a history of collections and outstanding amounts.
- Route cash collections to the appropriate drawer according to the cash-routing rules.

### 9.4 Main data entities

The installment module adds seven tables in the source design. The exact table definitions should be taken from the installment data-model section of the master source when implementing the schema. The module also relates to `sales`, `sale_items`, customer records, receivables, and payment/drawer movements.

### 9.5 Acceptance checks

- Create an installment sale with a down payment and duration.
- Verify that the installment price differs from the cash price where configured.
- Verify the calculated monthly amount and generated schedule.
- Print the contract and compare it with the saved sale.
- Record a partial installment collection and verify the schedule and remaining balance.
- Verify overdue installment reporting.
- Verify that a previously generated schedule is not changed by unrelated later configuration changes.

---

# 10. Repair and Spare Parts

**Original requirement group:** Unit 7 — Repairs and Spare Parts.

### 10.1 Repair-order lifecycle

The repair module manages repair orders from device intake through diagnosis, repair, and customer handover.

A repair order must capture:

- Customer and contact details.
- Device identity and condition at intake.
- Serial number/IMEI when available.
- Reported problem and diagnosis.
- Assigned technician.
- Repair status and status history.
- Spare parts consumed.
- Repair charges, costs, and resulting profit.
- Handover/delivery details.

### 10.2 Device and stock handling

- A device received for repair must be identifiable and traceable.
- Serialized devices must be reflected in the appropriate status (for example, `in_repair`) without being treated as ordinary available stock.
- Spare parts consumed by a repair must create stock movements.
- Parts supplied on a supplier's account must retain supplier/cost attribution.
- Repair parts must not be deducted without a recorded repair transaction.

### 10.3 Technician profit sharing

The source requires repair profit to be calculated and shared with the technician according to the configured arrangement/rules.

### 10.4 Main data entities

- `repair_orders`
- Customer and employee/technician records
- Spare-part/product records
- `stock_movements`
- Supplier-related records
- Repair revenue and expense/profit-sharing records.

### 10.5 Acceptance checks

- Create a repair order and verify its unique document number.
- Record the device's condition at intake.
- Move the order through its supported statuses and verify the status history.
- Consume a spare part and verify the stock movement.
- Complete the repair, calculate the repair result, and verify the technician's share.
- Hand the device back to the customer and preserve the completed order history.

---

# 11. Digital Wallets and Transfers

**Original requirement group:** Unit 8 — Wallets and Digital Transfers.

### 11.1 Wallet operations

The wallet module supports:

- Deposits.
- Withdrawals.
- Transfers identified by a transaction/reference number.
- Fees/commissions.
- Customer selection where applicable.
- Wallet transaction history and filtering.

### 11.2 Transaction integrity

- Each wallet transaction must record branch, user, timestamp, wallet/transaction type, amount, fees, and reference.
- A transfer must be represented consistently on both sides.
- The system must distinguish same-wallet/provider and different-wallet/provider fee rules where configured.
- Fee rules may include minimum and maximum transaction amounts and applicable fee values.
- Wallet balances must be derived from recorded transactions, not manually overwritten.
- Wallet-related cash must be reflected in the appropriate drawer.

### 11.3 Main data entities

- `wallets`
- `wallet_transactions`
- Settings/fee configuration
- `cash_movements`
- `drawers`

### 11.4 Acceptance checks

- Record a deposit and verify the wallet transaction and drawer movement.
- Record a withdrawal and verify the corresponding balance effect.
- Record a transfer by reference number and verify its transaction history.
- Test fee calculations for same-provider and different-provider transfers, including configured minimum/maximum limits.
- Verify that unauthorized users cannot alter wallet balances directly.

---

# 12. Cash Drawers and End-of-Day Closing

**Original requirement group:** Unit 9 — Drawers and Daily Closing.

### 12.1 Drawer model

The system must support the different operational drawers described by the source, including:

- Main cash drawer.
- Accessories drawer.
- Repair drawer.
- Wallet-related drawer/accounting flow.

Drawer routing must be configurable by transaction/revenue type.

### 12.2 Cash movements

- Each cash inflow and outflow must be recorded as a movement.
- Every movement must have a source/reference document.
- Revenue types are routed to their configured drawer.
- Cash collections for credit sales must always be routed to the cash drawer, as specified by the source.
- The system must not silently redirect a movement to a different drawer.

### 12.3 Shift closing and daily closing

- A cashier shift is opened and closed by an identified employee.
- The shift is tied to a branch and attendance record.
- Closing reconciles expected amounts with counted amounts.
- Differences must be visible and traceable.
- Daily closing aggregates the relevant drawer movements and operational totals.

### 12.4 Main data entities

- `drawers`
- `drawer_sessions`
- `cash_movements`
- `shifts`
- `attendance`
- `settings`
- Related sales, receivable, wallet, repair, and expense records.

### 12.5 Acceptance checks

- Open a shift and verify employee, branch, attendance, and opening state.
- Record sales and other income and verify that each movement reaches the configured drawer.
- Collect a credit receivable and verify that it goes to the cash drawer.
- Close a shift and verify expected cash, counted cash, and variance.
- Verify that every movement can be traced to its source document.

---

# 13. Branch Stocktaking

**Original requirement group:** Unit 10 — Stocktaking per Branch.

### 13.1 Stock count workflow

- Start a stock count for a selected branch.
- Count quantity-based products by quantity.
- Count serialized products by scanning/selecting individual serial numbers.
- Compare counted stock with system stock.
- Display shortages and surpluses before posting.
- Require authorization for posting adjustments.
- Post differences as stock movements; do not overwrite balances directly.

### 13.2 Controls

- A stock count belongs to one branch and has a unique sequential document number.
- The count records who performed and approved it.
- Posted adjustments must be auditable.
- A completed count must remain available for review.

### 13.3 Acceptance checks

- Start a count for one branch and verify that other branches' stock is excluded.
- Count a quantity product and a serialized product.
- Enter a discrepancy and verify the variance before posting.
- Post the count and verify the resulting movement records.
- Verify the audit log and document history.

---

# 14. Customer Profiles

**Original requirement group:** Unit 11 — Customer Profile.

### 14.1 Customer master record

The customer profile is shared across branches and is identified primarily by a unique mobile phone number.

The source data model includes:

```text
customers:
  id BIGSERIAL PRIMARY KEY
  phone VARCHAR(20) UNIQUE NOT NULL
  name VARCHAR(160)
  address TEXT
  notes TEXT
  credit_limit NUMERIC(12,2) DEFAULT 0
  created_at TIMESTAMPTZ DEFAULT now()
```

### 14.2 Customer history

A customer profile should provide a consolidated view of relevant activity, including:

- Sales and invoices.
- Credit balances and receivable payments.
- Installment agreements and collections.
- Repair orders and device history.
- Relevant delivery details.

### 14.3 Acceptance checks

- Create a customer and verify uniqueness of the phone number.
- Find the same customer from another branch.
- Open the customer profile and verify linked sales, credit, installment, and repair records.
- Update customer details and verify audit/history behavior where applicable.

---

# 15. Reports, Roles, and Permissions

**Original requirement group:** Unit 12 — Reports and Permissions.

### 15.1 Reporting scope

Reports must support branch-specific and consolidated views, subject to user permissions. The source calls for reporting across the main operational and financial areas, including:

- Inventory and stock movement.
- Sales and sales performance.
- Purchasing and supplier balances.
- Credit sales, receivables, and debt aging.
- Wallet transactions.
- Cash drawers and daily closing.
- Repairs and spare parts.
- Expenses and other income.
- Employee performance and commissions.
- Slow-moving stock.
- Discounts and related controls.

### 15.2 Filtering and exports

- Reports must support appropriate date and branch filters.
- Product reports must aggregate by item group and item type as well as product.
- Every list/report must export to Excel and PDF (`R-0.7`).
- Consolidated reports must not expose data to unauthorized users.

### 15.3 Roles and authorization

- Role/permission checks are enforced in the backend (`R-0.9`).
- Branch scope is enforced by the server.
- Sensitive actions such as discounts above cashier limits, credit-limit overrides, stock adjustments, and financial corrections require the appropriate permission.
- The owner has cross-branch visibility and the relevant approval authority.
- The UI may hide unavailable actions for usability, but the backend must still reject unauthorized requests.

### 15.4 Acceptance checks

- Test each role against permitted and forbidden screens/actions.
- Call protected endpoints directly as an unauthorized user and verify rejection.
- Compare branch reports with consolidated owner reports.
- Export reports to Excel and PDF and verify the selected filters are reflected.

---

# 16. Employees, Attendance, and Shifts

**Original requirement group:** Unit 13 — Employees, Attendance, and Check-in/Check-out.

### 16.1 Employee records

The source data model includes:

```text
employees:
  id BIGSERIAL PRIMARY KEY
  user_id BIGINT FK -> users.id
  name VARCHAR(120)
  phone VARCHAR(20)
  active BOOLEAN DEFAULT true
```

An employee record may be linked to a system login account.

### 16.2 Attendance

The source data model includes:

```text
attendance:
  id BIGSERIAL PRIMARY KEY
  employee_id BIGINT FK -> employees.id
  branch_id BIGINT FK -> branches.id
  check_in_at TIMESTAMPTZ NOT NULL
  check_out_at TIMESTAMPTZ
  source ENUM(app|manual)
  created_by BIGINT FK -> users.id
```

- Attendance records must identify employee, branch, check-in, check-out, and recording source.
- A shift must be associated with attendance from the same branch.
- Manual attendance entries must retain the identity of the user who created them.

### 16.3 Shifts

The source data model includes:

```text
shifts:
  id BIGSERIAL PRIMARY KEY
  branch_id BIGINT FK -> branches.id
  employee_id BIGINT FK -> employees.id
  attendance_id BIGINT FK -> attendance.id
  opened_at TIMESTAMPTZ
  closed_at TIMESTAMPTZ
  status ENUM(open|closed)
```

A cashier shift records who opened it, when it opened, when it closed, and its status.

### 16.4 Acceptance checks

- Record employee check-in and check-out.
- Verify branch and employee linkage.
- Attempt to open a shift without matching branch attendance and verify rejection.
- Close a shift and verify its final status and timestamps.
- Verify employee/shift information in reports.

---

# 17. Barcodes and Labels

**Original requirement group:** Unit 14 — Barcodes and Labels.

### 17.1 Barcode requirements

- Products must support barcode values in the catalog.
- Barcode scanning must identify the correct product in POS and inventory workflows.
- Serialized products must resolve to the correct physical unit where the barcode represents a unit/serial.
- Quantity products must resolve to the product and allow quantity entry.
- The system must support printing product labels/barcodes.

### 17.2 Acceptance checks

- Assign and print a barcode label.
- Scan the label in POS and verify the correct product is selected.
- Scan a serialized-unit label and verify the exact unit is selected.
- Verify that duplicate/invalid barcode handling is clear and does not silently select the wrong item.

---

# 18. Expenses and Other Income

**Original requirement group:** Unit 15 — Expenses and Other Income.

### 18.1 Expense records

- Record expenses with amount, category/type, branch, date/time, responsible user, and notes/reference as applicable.
- Support filtering by date and branch.
- Expenses must be linked to the correct drawer/cash movement when paid from cash.
- Expense changes must be auditable.

### 18.2 Other income

- Record income that does not originate from an ordinary product sale.
- Route each income type to its configured drawer.
- Preserve the source/reference for each movement.
- Include other income in relevant reports and daily closing.

### 18.3 Acceptance checks

- Create an expense and verify its branch, date, user, and financial movement.
- Create another-income record and verify drawer routing.
- Filter by date and branch.
- Verify both records in reports and audit history.

---

# 19. Partnerships and Profit Distribution

**Original requirement group:** Unit 16 — Partnerships and Profit Distribution.

### 19.1 Required capability

The system must calculate partnership balances and support partner settlements. Partnership accounting must be based on recorded business activity and configured sharing rules rather than manually edited totals.

### 19.2 Controls

- Define partners and their applicable shares/rules.
- Calculate each partner's share from the relevant financial results.
- Record settlements/payments and preserve their references.
- Make partnership results available in authorized reports.
- Keep partnership records auditable.

### 19.3 Acceptance checks

- Configure a partnership and its distribution rules.
- Generate a profit calculation for a defined period.
- Verify each partner's calculated share.
- Record a settlement and verify the remaining balance and audit record.

---

# 20. Website Integration

**Original requirement group:** Unit 17 — Integration with `jacob-store.org`.

### 20.1 Integration scope

The ERP must integrate with the Jacob Store website. The product catalog and relevant availability/pricing information must be connected to the website without creating a separate, conflicting source of truth.

### 20.2 Integration controls

- Product identity must remain consistent between ERP and website.
- Stock availability must reflect the appropriate ERP source.
- Website-originated orders, where enabled, must be identifiable as such.
- Orders must not create duplicate or untraceable stock/financial movements.
- Integration failures must be visible and recoverable.

### 20.3 Acceptance checks

- Verify that an ERP product can be mapped to its website representation.
- Update a product in the ERP and verify the expected website synchronization.
- Verify that website-originated transactions can be traced back to their source.
- Test integration failure and retry behavior without duplicate orders or stock movements.

---

# 21. Operations, Audit, and Backups

**Original requirement group:** Unit 18 — Operations and Backups.

### 21.1 Operational requirements

- Maintain an audit trail for sensitive changes and movements (`R-0.8`).
- Support database backup and recovery procedures.
- Make operational failures visible to authorized administrators.
- Preserve transaction/document history.
- Ensure that recovery does not duplicate financial or inventory movements.

### 21.2 Backup and recovery

The implementation must define and test:
- Backup frequency and retention.
- Secure backup storage.
- Restore procedure.
- Recovery verification.
- Access permissions for backup operations.

The source requires backup capability; exact infrastructure schedules and retention values must be confirmed during deployment planning rather than invented.

### 21.3 Acceptance checks

- Verify audit entries for edits, deletions, discounts, and financial movements.
- Create a backup and restore it in a controlled environment.
- Verify key records and relationships after restore.
- Verify that restored transactions are not duplicated.

---

# 22. Offline Operation and Synchronization

**Original requirement group:** Unit 19 — Offline Operation and Synchronization.

### 22.1 Offline capability

The source includes offline operation as a required capability, particularly for shop-floor continuity. The cashier workflow must be designed to continue safely when connectivity is unavailable, subject to the final offline scope and conflict rules.

### 22.2 Synchronization controls

- Locally queued operations must retain unique identifiers.
- Synchronization must not duplicate sales, payments, or stock movements.
- Conflicts must be detected and handled explicitly.
- The system must not silently overwrite newer server data.
- The user must be able to identify pending, synchronized, and failed operations.

### 22.3 Important implementation dependency

Offline operation depends on the POS, shift, drawer, stock, and transaction models being stable. The source places offline support in the cashier delivery stage. Exact conflict-resolution rules and the set of operations permitted offline should be explicitly finalized before implementation.

### 22.4 Acceptance checks

- Disconnect the client and test the approved offline operations.
- Reconnect and verify synchronization.
- Retry synchronization and verify idempotency/no duplicate documents.
- Simulate a conflict and verify that it is surfaced and resolved according to the agreed rule.

---

# 23. E-Invoicing and VAT

**Original requirement group:** Unit 20 — E-Invoicing and VAT.

### 23.1 Tax and invoice requirements

- Support the required tax settings and VAT-related invoice data.
- Invoice output must use the applicable tax configuration.
- Tax information is read at print time according to the source. Updating tax settings affects new invoices; it must not silently rewrite previously issued invoices.
- E-invoicing integration must preserve the relationship between the ERP sale and the electronic invoice/submission reference.

### 23.2 Acceptance checks

- Configure tax settings and create a new invoice.
- Verify tax information on the invoice output.
- Update tax settings and verify that historical invoices remain unchanged while new invoices use the updated settings.
- Verify electronic-invoice references/statuses where the integration is enabled.

---

# 24. Delivery and Cash on Delivery

**Original requirement group:** Unit 21 — Delivery and Cash on Delivery.

### 24.1 Delivery scope

The business offers delivery within Alexandria, including cash-on-delivery collection.

### 24.2 Delivery workflow

A delivery record should be linked to its originating sale/order and include customer, delivery address/contact, branch/source, delivery status, amount to collect, and collection result.

### 24.3 Financial integrity

- Cash collected on delivery must be recorded against the originating sale.
- The collection must be routed to the appropriate drawer.
- Failed, cancelled, or returned deliveries must not be treated as completed collections.
- Delivery status changes must be traceable.

### 24.4 Acceptance checks

- Create a delivery from a sale.
- Update delivery status through the supported lifecycle.
- Confirm successful cash collection and verify the sale/payment/drawer records.
- Record a failed delivery and verify that no false collection is posted.

---

# 25. Mobile and Desktop Experience

**Original requirement group:** Unit 22 — Mobile and Desktop.

### 25.1 Supported workflows

The source explicitly calls out mobile usability for:
- POS/sales.
- Stocktaking.
- Receiving goods.

The application must also support desktop use for administrative, reporting, configuration, and data-management work.

### 25.2 UX requirements

- Arabic RTL layout must be complete.
- Business data must be displayed in Arabic where entered in Arabic.
- Tables must not clip important columns.
- Forms must be practical on shop-floor devices.
- Barcode scanning and quick item selection must be supported in relevant workflows.
- The design must distinguish important statuses and financial values clearly.

### 25.3 Acceptance checks

Run the POS, stocktaking, and receiving workflows on an ordinary mobile device. Verify that all required fields, actions, and validation messages are accessible without relying on a desktop-only layout.

---

# 26. Screens and Data Model

The master source includes **118 screens**, organized into **17 screen groups**, and **67 database tables**, organized into **14 table groups**, plus five ERD diagrams. This section explains how to use those specifications in the functional implementation.

### 26.1 Screen specification standard

For every screen, document and implement:

- Screen name and route/identifier.
- Business purpose.
- Roles allowed to view it.
- Branch scope.
- Main actions and commands.
- Search, filters, and sorting.
- Validation and error states.
- Related requirement IDs.
- Data entities read and written.
- Export/print behavior where applicable.

### 26.2 Key screen groups

The source screen inventory covers the functional areas below. Screen identifiers from the source should be retained in implementation documentation:

1. Authentication and branch selection.
2. Dashboard and alerts.
3. Branches and warehouses.
4. Item hierarchy and product catalog.
5. Inventory balances and serial-unit details.
6. Stock movements and inventory search.
7. Reorder and dead-stock lists.
8. Inter-branch transfers.
9. POS and held invoices.
10. Sales confirmation and invoice printing.
11. Sales invoice list and invoice details.
12. Suppliers and purchase invoices.
13. Credit sales and receivable collection.
14. Installment contracts, schedules, and collections.
15. Repair orders and spare parts.
16. Wallets and wallet transactions.
17. Drawers, shifts, and daily closing.
18. Stocktaking.
19. Customer profiles.
20. Reports and exports.
21. Employees, attendance, and commissions.
22. Barcodes and labels.
23. Expenses and other income.
24. Partnerships and settlements.
25. Website, delivery, and integration operations.
26. Settings, tax configuration, audit, and backups.

> The original master contains detailed screen-by-screen descriptions and identifiers. During implementation, use those individual entries as the screen-level source of truth; the list above is the functional grouping, not a replacement for the original screen inventory.

### 26.3 Database design principles

- Use one relational database.
- Use foreign keys for relationships.
- Include branch and user attribution on operational movements.
- Use unique constraints for serial numbers and document numbers.
- Keep product definitions shared while stock balances remain branch-specific.
- Record all inventory changes in `stock_movements`.
- Record all financial changes in the appropriate transaction/ledger tables.
- Use audit records for sensitive changes.
- Preserve historical documents and use reversal movements instead of destructive deletion.

### 26.4 ERD coverage

The source contains five ERD diagrams. The implementation should retain the relationships between:

- Branches, users, user-branch assignments, and warehouses.
- Products, item hierarchy, serial units, stock levels, and stock movements.
- Sales, sale items, payments, customers, and receivables.
- Suppliers, purchases, supplier balances, and received stock.
- Employees, attendance, shifts, drawers, and cash movements.
- Repair orders, spare parts, and technicians.
- Wallet transactions and related financial movements.
- Installment agreements, schedules, and collections.

### 26.5 Data dictionary rule

Use the exact field names and types from the original data-model section when creating migrations. Do not infer a new schema from this functional summary where the source provides a more detailed definition.

---

# 27. Design System

**Original source:** Design guide section, including colors, spacing, component sizes, four fully specified screens, and mobile rules.

### 27.1 Design-system coverage

The original design guide defines:
- Color palette.
- Spacing and sizing.
- Reusable UI components.
- Layout rules.
- Four fully specified screens.
- Mobile behavior.

### 27.2 Functional design requirements

- Arabic RTL is the primary interface direction.
- Use consistent typography, spacing, form controls, buttons, tables, dialogs, and status indicators.
- Ensure tables and forms remain readable in Arabic.
- Use clear visual hierarchy for totals, balances, discounts, warnings, and approval states.
- Keep critical POS actions easy to reach.
- Provide clear loading, empty, success, validation, and failure states.
- Do not use color as the only indicator of status.

### 27.3 Design implementation note

The exact color values, spacing tokens, component dimensions, and four screen layouts are defined in the source design-guide pages. They should be transcribed into the frontend design tokens and component library rather than replaced with arbitrary values.

---

# 28. Sales, Purchase, and Invoice Workflows

This section consolidates the detailed transaction behavior described in the source's sales and invoice section.

## 28.1 Sales workflow

The source defines a **19-step sales flow**. The workflow must be implemented as a controlled transaction, not as unrelated UI actions.

### Before the sale

1. Confirm that the cashier has an open shift.
2. Confirm attendance is recorded for the same branch.
3. Confirm the required drawer state.
4. Open POS only after all prerequisites pass.

### Build the sale

5. Search for or scan products.
6. Select exact serialized units by serial number/IMEI.
7. Enter quantities for quantity-tracked products.
8. Validate availability and prevent duplicate sale of serialized units.
9. Apply line-level discounts subject to cashier permissions and minimum-price rules.
10. Apply invoice-level discount or coupon rules without violating the source's non-combination and daily-limit rules.
11. Allow the cashier to hold and resume an invoice (F6).
12. Select the customer where required.
13. Select the payment arrangement: cash, wallet, split payment, credit, or installment where authorized.
14. For credit, calculate the customer's available credit and enforce the credit limit/approval.
15. For installments, calculate the down payment, installment price, term, monthly amount, schedule, and contract.

### Confirm the sale

16. Validate all business rules again on the server.
17. Save the sale and allocate the next unique branch invoice number at confirmation.
18. Persist sale items, payments, stock movements, serialized-unit status changes, receivables/installment records, and drawer/wallet effects consistently.
19. Show the completed-sale screen with invoice number, paid amount, remaining amount, and available print/share actions.

## 28.2 Discount and credit controls

- Discounts above cashier authority require approval.
- The server enforces discount permissions and daily limits.
- The server enforces customer credit limits.
- The system must reject over-limit transactions unless the specified approval is recorded.
- Approval must be attributable to the approving user.

## 28.3 Invoice printing and sharing

The source specifies:
- 80 mm receipt printing.
- A4 invoice printing.
- PDF export.
- WhatsApp sharing.
- Reprinting.
- Tax information on invoice output.
- Customer WhatsApp destination where applicable.

Tax settings are read at print time. Changes to tax configuration apply to new invoices and must not rewrite previously issued invoices.

## 28.4 Sales invoice list and details

The sales list supports:
- Branch-aware access: owner/admin can see all permitted branches; branch users see their branch.
- Search by invoice number/serial/customer number as specified.
- Date and payment filters.
- Opening invoice details.
- Export.

Invoice details include:
- Invoice line items.
- Paid and remaining amounts.
- Payment method.
- Authorized editing/cancellation behavior.
- Reversal movement for cancellation.
- Returns.
- WhatsApp sharing and printing.
- Audit logging in `audit_log`.

## 28.5 Invoice numbering

- Allocate the invoice number at confirmation.
- Use a branch-specific sequential series.
- Never duplicate or reuse a number, even after deletion or cancellation.
- Preserve the invoice's relationship to its branch and source transaction.

## 28.6 Cash routing

Revenue types are routed to configured drawers, and each movement stores the invoice/reference document. Cash collections for credit sales always go to the cash drawer; routing must not silently change that rule.

## 28.7 Purchase invoice workflow

A purchase invoice must identify the supplier, receiving branch, products, quantities/serial units, costs, payments, and resulting supplier balance. Receiving must update inventory through movements. Serialized units must retain supplier and purchase provenance.

## 28.8 Purchase invoice and sales invoice distinction

Sales and purchase documents may share common invoice infrastructure, but their business meaning and accounting effects differ:

| Area | Sales invoice | Purchase invoice |
|---|---|---|
| Counterparty | Customer | Supplier |
| Main stock effect | Stock out | Stock in |
| Financial effect | Revenue / payment / receivable | Cost / payment / supplier payable |
| Product lines | Sold items | Purchased/received items |
| Serial-unit history | Sale/customer/invoice | Acquisition/supplier/purchase |
| Document purpose | Evidence of sale | Evidence of purchase and receipt |

The source includes a combined invoice-field discussion. Preserve the distinctions above even if a shared invoice table or shared printing infrastructure is used.

---

# 29. Implementation Roadmap

The source defines eight dependency-ordered phases. A phase is accepted only after its acceptance tests pass. This is a dependency sequence, not merely a suggested priority list.

| Phase | Name | Scope |
|---|---|---|
| 1 | Foundation | Real database, authentication and permissions, branches and linked warehouses, item hierarchy, both product tracking types (`serialized` / `quantity`), branch stock, movements, and data migration. |
| 2 | Cashier | Shifts, POS, barcode, cash payment, invoices and 80 mm/A4 printing, cash drawer, cost/margin visibility, minimum sale price, shift closing, attendance, and offline/synchronization capability. This phase enables a controlled pilot in one branch. |
| 3 | Purchasing and Credit | Suppliers, purchase invoices, supplier balances, buying used devices from customers, credit sales, collections, credit limits, and debt aging. |
| 4 | Transfers and Stocktaking | Inter-branch transfers and stocktaking with variances. Depends on Phase 1 and barcode capability from Phase 2. |
| 5 | Repairs | Repair orders and statuses, device intake/condition, supplier-account spare parts, repair profit, and technician sharing. |
| 6 | Wallets and Drawers | Wallets, transfers and fees, accessories/repair/wallet drawer flows, and daily closing. Depends on shifts/drawers from Phase 2 and collections from Phase 3. |
| 7 | Expenses and Reports | Expenses and other income, consolidated/comparative reports, employee performance and commissions, dead stock, discounts and permissions, alerts, accountant exports, audit log, and backups. |
| 8 | Partnerships, Website, Delivery, and E-Invoicing | Partnership calculations and settlements, `jacob-store.org` integration, delivery/COD, electronic invoicing, and VAT. Depends on stable inventory and sales; e-invoicing also depends on the final tax configuration. |

---

# 30. Migration, Pilot, and Training

## 30.1 Data migration

The source defines migration checks `M-1` through `M-5`. The migration scope includes:

- Import products from Excel/CSV.
- Import opening stock for each branch as opening movements.
- Import serialized units with their serial numbers.
- Import customer credit balances.
- Produce a reconciliation report.
- Require reconciliation to match before migration is closed.

Opening balances must be represented as traceable opening transactions, not as unexplained manual balance edits.

## 30.2 Pilot

The source defines pilot checks `P-1` through `P-4`.

- Run the pilot for one month at Palm Hills.
- Keep the other two branches on their existing process during the pilot.
- Record every sale, stock count, and closing operation in the new system at the pilot branch.
- At the end of the month, compare system figures with the branch's actual figures.
- Roll out to the other branches in the same controlled order after the pilot is accepted.

## 30.3 Training and documentation

The source defines training checks `T-1` through `T-3`.

Prepare a role-specific guide for:
- Cashier.
- Branch manager.
- Technician.
- Warehouse keeper.
- Owner.

Provide a training session for each role. Provide an owner-only settings guide.

---

# 31. Delivery and Acceptance Principles

### 31.1 Definition of done

A requirement is not complete merely because a screen exists or a button appears to work. It is complete only when:

1. The required behavior is implemented.
2. The backend enforces the relevant business rules and permissions.
3. Data is persisted in the shared database.
4. Inventory and financial effects are recorded consistently.
5. The relevant audit trail exists.
6. The requirement's acceptance test passes.

### 31.2 Acceptance tests are part of delivery

The source uses requirement IDs (`R-x.y`) and acceptance-test IDs (`C-x.y`). The acceptance tests are mandatory delivery criteria, not optional suggestions.

### 31.3 Priority principle

The source emphasizes that the business-critical foundation is sales, inventory, and cash-drawer integrity. Items that may be deferred without stopping store operations include partnership features, website integration, dead-stock alerts, detailed debt aging, accountant exports, and delivery—subject to the agreed phase plan.

### 31.4 Source-of-truth rule

This English functional edition is an organized working specification. Where an exact screen identifier, database field definition, design token, detailed acceptance-test wording, or one of the original 118 screen descriptions is required, use the corresponding detailed entry in the Arabic master document as the authoritative source. Do not invent missing field definitions or silently change the business rules.

---

## Appendix A — Core Technical Identifiers

The following identifiers are intentionally retained as written in the source:

- `branches`
- `user_branches`
- `warehouses`
- `item_tree`
- `products`
- `serial_units`
- `stock_levels`
- `stock_movements`
- `reorder_rules`
- `sales`
- `sale_items`
- `sale_payments`
- `customers`
- `suppliers`
- `receivables`
- `receivable_payments`
- `repair_orders`
- `wallets`
- `wallet_transactions`
- `drawers`
- `drawer_sessions`
- `cash_movements`
- `employees`
- `attendance`
- `shifts`
- `commission_rules`
- `audit_log`
- `tax_settings`
- `whatsapp_templates`

## Appendix B — Key Status Values

Values explicitly identified in the source include:

- Product tracking: `serialized`, `quantity`
- Serial-unit status: `in_stock`, `sold`, `in_repair`, `returned`, `damaged`
- Stock movement direction: `in`, `out`
- Stock movement reason: `purchase`, `sale`, `transfer`, `count`, `return`, `adjustment`
- Transfer status: `draft`, `completed`, `cancelled`
- Shift status: `open`, `closed`
- Attendance source: `app`, `manual`

## Appendix C — Important Business Invariants

1. A serialized unit can be sold only once while available.
2. A transfer is atomic across source and destination branches.
3. A completed transfer is reversed through compensating movements, not deleted.
4. A stock balance changes only through a recorded stock movement.
5. Every operational transaction has branch, user, and timestamp attribution.
6. Every document number is unique within its branch sequence and never reused.
7. Discount and credit limits are enforced by the backend.
8. A cashier cannot access POS before required attendance, shift, and drawer preconditions are met.
9. Cash collections for credit sales are routed to the cash drawer.
10. Historical invoices are not silently rewritten when tax settings change.
11. Offline synchronization must not create duplicate transactions.
12. Every sensitive change and financial movement must be auditable.

---

**End of functional specification.**
