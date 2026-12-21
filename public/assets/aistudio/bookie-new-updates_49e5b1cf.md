# Task: Implement Customer Change Requests for the Bookie Project

You are acting as a senior full-stack engineer working on the **Bookie** project (including client storefront, admin/staff portal, reporting, and any companion apps/subsystems). Implement all 7 customer-requested changes below in a clean, backward-compatible, and efficient manner.

Before editing code, quickly inspect the repository structure to locate:
- Auth/RBAC middleware, roles, and permission guards
- Order state machine, checkout flow, order review/close/reopen handlers, and notification services
- Books/catalog management tables and action columns
- Theme/branding/locale settings and client-side persistence
- Report generators and Excel/data export utilities across all project subsystems

## Requirements

1. **Reports & Excel Export Clarity**
   - Upgrade report generation so table layouts and column headers are clearer and more informative than the current output.
   - Ensure Excel (`.xlsx`/`.csv`) exports preserve formatting, headers, types, and RTL/Arabic readability where applicable.

2. **Role-Based Access: Employee Role Under Admin**
   - Expand roles beyond `client` and `admin` to include an `employee` (staff) role associated with/scoped under admin management.
   - Add granular permission checks (RBAC/ABAC) and UI controls so admins can assign/manage employee permissions safely.

3. **Order Lifecycle, Notifications & Checkout Bug Fix**
   - Update the order status enum/workflow and UI labels to:
     1. `قيد الانتظار` (Pending)
     2. `تمت الموافقة على طلبك للشراء` (Approved for purchase)
     3. `بانتظار الشحن` (Awaiting shipping)
     4. `تم الشحن` (Shipped)
     5. `جاري توصيل طلبك` (Out for delivery)
     6. `تم التوصيل` (Delivered)
   - Trigger client notifications (in-app/push/email/SMS—whichever channels exist in the repo) on status transitions.
   - **Bug fix:** Storefront checkout currently sets orders straight to "Purchased" instead of `قيد الانتظار`. Fix checkout initialization so new orders start as `قيد الانتظار` (unless an explicit paid/instant flow requires otherwise, verified against existing tests).

4. **Settings: Custom Colors, Light/Dark Mode & Full Client Language Switching**
   - Replace single-preset color selection in Appearance/Branding settings with custom color selection (plus logo support).
   - Add Light/Dark theme switching with persistence.
   - Implement full client-side language switching across settings and customer-facing views (not partial strings).

5. **Order Review Close / Reopen State Transitions**
   - When closing an order review, immediately reflect `تم الشراء` (Purchased) for the client.
   - When reopening an order review, transition the client back to `قيد الانتظار` (Pending) and ensure gradual progression from the debtor/balance (`المدين`) section matches accounting/ledger rules.

6. **Books Actions Column Labels**
   - In the Books/catalog table actions/status area, replace the placeholder three dashes (`---`) with explicit availability actions/labels: `متاح للعميل` (Available to client) and `غير متاح` (Unavailable).

7. **Unified Data Export Across All Project Systems**
   - Audit and update data export endpoints, UI controls, and shared export helpers across every module/system in the project so behavior, filters, permissions, and formats are consistent.

## Execution Strategy (Most Efficient Order)

1. **Recon & Plan:** Map affected files, DB migrations, API contracts, and shared types in one pass; list any ambiguities before writing migrations.
2. **Data & Auth Layer:** Add migrations/enums for roles, permissions, order statuses, and book availability; backfill existing records safely.
3. **Backend & Workflows:** Fix checkout initial status, implement status transition + notification hooks, update close/reopen review logic, and unify export services.
4. **Frontend & Settings:** Build custom theme/dark-mode/i18n wiring, employee permission UI, clearer Excel reports, and Books `متاح للعميل` / `غير متاح` controls.
5. **Verification:** Run typechecks, lint, unit/integration tests, and migration dry-runs; summarize all changed files, DB changes, and any remaining manual QA steps.

## Constraints & Guardrails
- Keep changes modular; reuse existing UI primitives, API clients, and auth helpers.
- Do not break existing API consumers without a clear migration/fallback.
- Guard all new mutations and export endpoints with role/permission checks.
- Report any unverified assumptions or missing environment/notification configs at the end.[cite: 1, 2]