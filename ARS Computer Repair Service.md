# ARS Computer Repair Service — Production Requirement Document (PRD)

**Version:** 1.1.0  
**Date:** 11 December 2026  
**Author:** Akai  
**Status:** Production  

---

## §1 — Executive Summary

ARS Computer Repair Service is an offline-capable, browser-based repair shop management system designed for small-to-medium computer repair businesses. It enables technicians to manage repair jobs, track inventory, generate invoices, communicate with clients via WhatsApp, and maintain a complete client directory — all without requiring a backend server, database, or internet connection.

The application runs entirely in the browser using `localStorage` for persistence and is built with React 19, TypeScript, Vite 6, and custom vanilla CSS. It is deployed as a static site on Cloudflare Pages.

---

## §2 — Product Vision & Goals

### 2.1 Vision
Redefine how computer repair shops manage their daily operations with a fast, secure, and offline-first experience that requires zero infrastructure.

### 2.2 Goals
- **Zero Infrastructure**: No server, no database setup — runs locally in the browser using localStorage.
- **Offline-First**: Fully functional without internet connectivity.
- **Single-Operator Optimized**: Designed for a single technician or small team operating one shop.
- **WhatsApp-Integrated**: Instant client communication with pre-built message templates.
- **License-Protected**: ECDSA P-256 cryptographic licensing system for commercial distribution.

---

## §3 — Target Market & Users

### 3.1 Primary Market
Indian computer repair shops (IN market). Currency is INR (₹). WhatsApp phone normalization defaults to country code `91`.

### 3.2 User Personas

| Persona | Description |
|---|---|
| **Shop Owner / Technician** | Single operator managing intake, repair, billing, and client communication. Primary user of all modules. |
| **Administrator (License Issuer)** | Holds the private ECDSA key. Issues license keys, processes deactivation codes, manages license lifecycle via a separate issuer console. |

---

## §4 — Application Category

**Category:** Business / Productivity / Shop Management  
**Sub-category:** Repair Service Management System (Service CRM + Inventory + Invoicing)

---

## §5 — Technology Stack

| Layer | Technology | Version |
|---|---|---|
| Frontend Framework | React | 19.x |
| Build Tool | Vite | 6.x |
| Language | TypeScript | 5.7.x |
| Routing | React Router DOM | 7.x |
| Icons | Lucide React | 0.460.x |
| Notifications | React Hot Toast | 2.4.x |
| Styling | Custom Vanilla CSS | — |
| Deployment | Static Hosting (Cloudflare Pages / Static SPA) | — |
| Storage | Browser localStorage | Web API |
| Cryptography | Web Crypto API (SHA-256 & ECDSA P-256) | Web API |

### 5.1 No Backend Dependencies
- No server-side API, no database, no authentication server.
- All data persists in `localStorage` on the user's browser.
- License verification uses the browser's built-in Web Crypto API.

---

## §6 — Functional Requirements

### §6.1 — Authentication (AUTH)

| ID | Requirement |
|---|---|
| AUTH-01 | Supports offline multi-account registration and login via **username, email, or both** (`authService.ts`), with a legacy single-password fallback (`admin` / `password`) when no accounts are registered yet (`ars_accounts` is empty). |
| AUTH-02 | Registered passwords are salted per account (`12`-byte random salt) and hashed with Web Crypto `SHA-256` (with Unicode-safe Base64 fallback on non-HTTPS LAN origins where `crypto.subtle` is unavailable). |
| AUTH-03 | Session state is persisted to `localStorage` keys `demo_session` (`"true"` / `"false"`) and `ars_current_user` (`AuthUser` JSON). |
| AUTH-04 | Failed login or registration displays an inline `field-error` alert (`role="alert"`), highlights the input border, pops a toast, and triggers a 0.4s CSS `shake` animation. |
| AUTH-05 | If already authenticated, navigating to `/login` or `/register` redirects to `/` (Dashboard). |
| AUTH-06 | All authenticated routes are wrapped in a `ProtectedRoute` guard that redirects unauthenticated users to `/login`. |
| AUTH-07 | Login and registration include a simulated 250ms UX delay before resolving. |
| AUTH-08 | Multi-tab session sync: `storage` event listener updates `isAuthenticated` and `currentUser` when another tab logs in/out. |
| AUTH-09 | Logout clears `demo_session` and `ars_current_user`, then redirects to `/login`. |
| AUTH-10 | Auth UI provides a split-panel layout (`Sign In` / `Register` tabs synced with `#/login` and `#/register`), show/hide password toggle, Caps Lock warning, 3-bar password strength meter on registration, and dynamic shop title from Settings. |

---

### §6.2 — Dashboard (DASH)

| ID | Requirement |
|---|---|
| DASH-01 | The dashboard displays a personalized greeting based on time of day: "Good Morning" (before 12:00), "Good Afternoon" (12:00–16:59), "Good Evening" (17:00+). |
| DASH-02 | Greeting includes the owner's name from Settings (fallback: "there"). |
| DASH-03 | Four KPI cards are displayed in a responsive 4-column grid: |
|  | **a)** Total Today — count of jobs created today. |
|  | **b)** Pending Repairs — count of jobs with status `Pending`. |
|  | **c)** Completed Today — count of jobs with status `Repaired` and `updated_at` matching today. |
|  | **d)** Unpaid Balance — sum of `getJobBalance()` across all jobs with `payment_status === 'Unpaid'`. |
| DASH-04 | A Revenue Chart component visualizes revenue data from all jobs. |
| DASH-05 | A Stock Alerts component displays products at or below their `min_stock_alert` threshold. |
| DASH-06 | An Activity Timeline shows the most recent job activity (sorted by `updated_at` descending). |
| DASH-07 | A Quick Stats card shows: Total Jobs count, Total Revenue (sum of all `getJobTotal()`), and Inventory Items count. |
| DASH-08 | Global search hotkey: pressing `/` (when not in an input/textarea) focuses the global search box in the top bar. |

---

### §6.3 — Repair Jobs (REP)

#### §6.3.1 — Service Queue (Listing)

| ID | Requirement |
|---|---|
| REP-01 | Jobs are listed in reverse chronological order (newest first) by `created_at`. |
| REP-02 | Each job card displays: `job_id` (monospace), client name, device info (`device_type · device_brand device_model`), repair issue, mobile number, parts count, total amount, and balance due. |
| REP-03 | Status badge is clickable and cycles through: `Pending` → `Repaired` → `Return` → `Pending`. |
| REP-04 | Payment badge is clickable and toggles between `Paid` and `Unpaid`. |
| REP-05 | Search filters across: `job_id`, `client_name`, `mobile_number`, `device_type`, `device_brand`, `device_model`, `serial_number`. Search is case-insensitive substring matching. |
| REP-06 | Expandable filter panel with dropdown filters for Status (`All | Pending | Repaired | Return`) and Payment (`All | Paid | Unpaid`). |
| REP-07 | Quick action buttons per job: Edit, Invoice, WhatsApp (intake message), Delete. |
| REP-08 | Job display ID format: `ARS-{YYYY}-{NNNN}` — monotonic per calendar year using a persisted high-water sequence counter (`ars_job_seq`) so deleted job/invoice IDs are never reused. |
| REP-09 | Empty state: "No jobs found" with contextual message (either "Create your first repair job" or "Try adjusting your search or filters"). |
| REP-10 | The "New Repair Job" button is disabled with a lock icon when the license status does not permit job creation (`expired` or `revoked`). |
| REP-11 | The search query is reflected in the URL as `?search=` query parameter (for deep-linking from global search). |

#### §6.3.2 — Repair Form (Create / Edit)

| ID | Requirement |
|---|---|
| REP-12 | Multi-section form with four card sections: Client Details, Device Information, Diagnostics & Components, Capital Ledger & Workflow. |
| REP-13 | Required fields (validated on submit): `client_name`, `mobile_number`, `device_brand`, `device_model`, `repair_issue`. Custom device type is required when "Custom" option is selected. |
| REP-14 | Flexible local intake date: defaults to today's local date; a **Custom Date** button opens an unrestricted date picker (`type="date"`) for selecting past (back-dated) or upcoming intake dates, and **Use Today** resets to the current date. Supported in both create and edit modes. |
| REP-15 | Device type selector: three toggle buttons (`Laptop | Desktop | Custom`). Custom reveals a free-text input. |
| REP-16 | Product Picker (§6.4.2) allows attaching inventory parts via autocomplete or adding inline custom parts (`+ Add` / `+ Add Part`) with custom name, price, and quantity. |
| REP-17 | Live ledger summary displays: Labor Charge, Parts Total (count), Grand Total, Advance Paid, Balance Due. |
| REP-18 | Balance Due is color-coded: red/pink when > 0, green when ≤ 0. |
| REP-19 | Status dropdown: `Pending | Repaired | Return`. Payment dropdown: `Unpaid | Paid`. |
| REP-20 | Stock reconciliation on update: old parts are restored to inventory, new parts are deducted (atomic two-step). |
| REP-21 | On job creation, stock is deducted for all attached parts. |
| REP-22 | On job deletion, stock is restored for all attached parts. |
| REP-23 | In edit mode, the form pre-populates with the existing job's data. |
| REP-24 | License gate: creating a new job is blocked if `canCreateJobs(status)` returns false. A full-page "License required" card is shown instead. |

---

### §6.4 — Inventory Management (INV)

#### §6.4.1 — Product CRUD

| ID | Requirement |
|---|---|
| INV-01 | Full CRUD operations for products: Create, Read (list), Update, Delete. |
| INV-02 | Product fields: `name` (required), `standard_price` (₹), `stock_level`, `min_stock_alert`. |
| INV-03 | Products are filterable by name (case-insensitive substring search). |
| INV-04 | Each product displays a stock status badge: **Low** (orange, with `AlertTriangle` icon) when `stock_level ≤ min_stock_alert`, or **Healthy** (green, with `CheckCircle2` icon) otherwise. |
| INV-05 | Product data is displayed in a table layout with columns: Name, Price, Stock, Min Alert, Status, Actions. |
| INV-06 | Add/Edit uses a modal dialog with the product form. |
| INV-07 | Delete uses a confirmation modal. On deletion, if a product is attached to a job, stock restore silently skips missing products. |
| INV-08 | Product ID format: `prod-{timestamp}-{random7}`. |
| INV-09 | Page header shows total product count and count of low-stock items. |

#### §6.4.2 — Product Picker (Job Attachment)

| ID | Requirement |
|---|---|
| INV-10 | The Product Picker component supports attaching inventory products via autocomplete search and adding ad-hoc custom parts inline (with `custom-...` `product_id` skipped cleanly during inventory stock sync). |
| INV-11 | Each attached part captures: `product_id`, `name` (denormalized snapshot), `price` (snapshot at assignment time), `quantity`. |
| INV-12 | The picker displays available inventory products and allows adjusting quantity. |
| INV-13 | Job-product assignment ID format: `jp-{timestamp}-{random7}`. |

---

### §6.5 — Client Directory (CLI)

| ID | Requirement |
|---|---|
| CLI-01 | Clients are auto-aggregated from repair jobs. No manual client creation. |
| CLI-02 | Client identity key: `{name_lowercase_trimmed}_{normalized_phone}` using `normalizePhone()` (falls back to trimmed mobile if non-numeric). |
| CLI-03 | Each client card shows: avatar initial (first letter), name, mobile, total revenue, total job count. |
| CLI-04 | Clients are sorted by total revenue (descending). |
| CLI-05 | Expandable card reveals: address, full repair history (sorted newest-first). |
| CLI-06 | Each repair history entry shows: `job_id`, date, device brand/model, total, WhatsApp button. |
| CLI-07 | Action buttons: Call (opens `tel:` link), WhatsApp (opens template chooser), Expand/Collapse toggle. |
| CLI-08 | Search filters by name or mobile (case-insensitive substring). |
| CLI-09 | WhatsApp template chooser (§6.7) opens as a modal when WhatsApp button is clicked. |

---

### §6.6 — Invoice Generation (INV-P)

| ID | Requirement |
|---|---|
| INV-P01 | Print-ready invoice template renders on a fixed white background (theme-independent). |
| INV-P02 | Invoice layout: Header (shop name, address, contact, email), Invoice metadata (number, date, payment status), Billed To (client), Device Details, Line Items table, Totals, Footer. |
| INV-P03 | Line items include: "Labor / Repair Charge" (always first), then each attached part with name, quantity, unit price, amount. |
| INV-P04 | Totals section: Subtotal, Advance Paid (subtracted), Balance Due. |
| INV-P05 | "PAID" watermark stamp appears when `payment_status === 'Paid'`. |
| INV-P06 | Footer text: "Thank you for choosing {shopName}. We appreciate your business! Goods once sold are not returnable. This is a computer-generated invoice and does not require a physical signature." |
| INV-P07 | Print action calls `window.print()`. CSS `@media print` rules ensure only the invoice renders. |
| INV-P08 | Invoice No uses the job's display `job_id` (e.g., `ARS-2026-0001`). |
| INV-P09 | Date format: `DD MMM YYYY` (en-IN locale, e.g., "22 Jul 2026"). |

#### §6.6.1 — Invoice License Gating

| ID | Requirement |
|---|---|
| INV-P10 | Invoice printing is gated by the licensing system. |
| INV-P11 | Licensed users: unlimited printing. |
| INV-P12 | Trial users: limited to 3 unique job invoices. Re-printing a previously printed job does not count. |
| INV-P13 | When a job invoice is printed, its `job_id` is recorded in `ars_printed_invoices` (deduplicated array). |
| INV-P14 | When the trial limit is reached, the print view is replaced by a "Printing locked" card with links back to Repairs and Settings; `<InvoicePrintTemplate>` is not mounted so `Ctrl+P` cannot bypass the lock. Missing job IDs redirect safely inside `useEffect`. |

---

### §6.7 — WhatsApp Integration (WA)

| ID | Requirement |
|---|---|
| WA-01 | WhatsApp messaging uses the `wa.me` deep link API with URL-encoded pre-filled messages. |
| WA-02 | Phone normalization: strip non-digits, drop leading `0`, prepend `91` if the number is 10 digits (Indian local format). Numbers already starting with `91` (12+ digits) are kept as-is. |
| WA-03 | **Intake Template**: Sent when a device is booked in. Includes: shop name (bold), greeting, Job ID, Device, Issue, shop contact. |
| WA-04 | **Completion Template**: Sent when repair is complete. Includes: shop name (bold), congratulations, device, Job ID, final amount, balance due (or "Payment received in full"), pickup instructions, shop contact. |
| WA-05 | **Invoice Summary Template**: Itemized breakdown. Includes: Job ID, device, bill details (labor + each part × quantity), total, advance paid, balance due, payment status, shop contact. |
| WA-06 | Currency formatting: `₹` prefix with `en-IN` locale, maximum 2 fraction digits. |
| WA-07 | All WhatsApp links open in a new tab with `noopener,noreferrer` security attributes. |
| WA-08 | Template chooser modal (used in Client Directory and Repairs page) allows selecting from: Job Intake, Repair Complete, Invoice Summary. |
| WA-09 | **License Purchase Flow**: "Buy via WhatsApp" sends a pre-formatted purchase request to the admin WhatsApp number (`917020393676`) with plan details, shop info, and Installation ID. |

---

### §6.8 — Licensing System (LIC)

#### §6.8.1 — Cryptographic Scheme

| ID | Requirement |
|---|---|
| LIC-01 | Algorithm: ECDSA, curve P-256, hash SHA-256 (Web Crypto API). |
| LIC-02 | Signed message format: `{installationId}|{expiry}|{plan}` (UTF-8 encoded). |
| LIC-03 | License key encoding: Base64 of the `LicensePayload` JSON (unicode-safe via TextEncoder/TextDecoder). |
| LIC-04 | Verification checks (in order): (a) Installation ID match, (b) Expiry not passed (`expiry > Date.now()`), (c) ECDSA signature is valid. |
| LIC-05 | The application embeds only the public key (JWK format). The private key exists only in the admin issuer console. |

#### §6.8.2 — Installation ID

| ID | Requirement |
|---|---|
| LIC-06 | Format: `ARS-INST-{XXXX}-{XXXX}-{XXXX}` (4-character chunks, using charset: `ABCDEFGHJKMNPQRSTUVWXYZ23456789`). |
| LIC-07 | Generated lazily on first access (`ensureInstallationId()`). Persisted to `ars_installation_id`. |
| LIC-08 | Uses `crypto.getRandomValues()` for cryptographically secure random generation. |

#### §6.8.3 — Status Resolution

| ID | Requirement |
|---|---|
| LIC-09 | Status is resolved in this order: `revoked` → `licensed` (if saved key valid) → `expired` (if trial ≥ 3 prints) → `trial`. |
| LIC-10 | **Revoked**: Permanent block until admin re-issues. Activation is blocked. |
| LIC-11 | **Licensed**: Full access, all features unlocked, unlimited invoice printing. |
| LIC-12 | **Expired**: Trial limit reached. Job creation and invoice printing blocked. |
| LIC-13 | **Trial**: Default state. Limited to 3 unique printed invoices. Full job creation. |
| LIC-14 | Invalid/tampered/expired saved keys are cleared and fall through to trial/expired; if `crypto.subtle` is unavailable (e.g., plain HTTP LAN origin), the saved key is preserved untouched rather than wiped. |

#### §6.8.4 — Activation & Deactivation

| ID | Requirement |
|---|---|
| LIC-15 | Activation: User pastes a Base64 license key. Verified against public key and Installation ID. On success, saved to `ars_license_key`. |
| LIC-16 | Activating a fresh key un-revokes the machine (admin re-issue flow) and clears any stored deactivation code. |
| LIC-17 | Deactivation: Clears the key, marks machine revoked (`ars_license_revoked = "true"`), generates and persists a deactivation code (`ars_deactivation_code`). |
| LIC-18 | Deactivation code format: `ARS-DEACT-{Base64(DeactivationPayload)}`. Contains: `type`, `oldInstallationId`, `oldLicenseKey`, `deactivatedAt`. |
| LIC-19 | The deactivation code is displayed for the user to copy and persists across page reloads while the machine remains revoked. |

---

### §6.9 — Backup & Restore (BAK)

| ID | Requirement |
|---|---|
| BAK-01 | **Export**: Generates a JSON file containing all application data. Triggers a browser download. Filename: `ARS-Backup-{YYYY-MM-DD}.json`. |
| BAK-02 | Backup includes: `version`, `timestamp`, `appName`, `data` (`repair_jobs`, `products`, `settings` with `demo_password` redacted to `""`, `license`, and optional `accounts`). |
| BAK-03 | **Validation**: Imported files are validated for: valid JSON, correct `appName` ("ARS Computer Repair Service"), presence of `version`, valid `data.repair_jobs` (array), valid `data.products` (array), and valid `data.settings` / `data.license` objects. |
| BAK-04 | **Restore**: Replaces current jobs, products, settings (preserving the current legacy password if the backup's `demo_password` is empty), license (resetting any local revocation/deactivation state), and accounts (when present). |
| BAK-05 | After restore, the page reloads (600ms delay) so all components re-read fresh state. |
| BAK-06 | Restore requires user confirmation via a modal ("This will replace all current data… This cannot be undone."). |
| BAK-07 | Theme is NOT included in backup — it stays as a local preference. |
| BAK-08 | Last backup timestamp is displayed in Settings. Stored in `last_backup_time`. |
| BAK-09 | Backup version: `1.0.0`. |

---

### §6.10 — Theming (THM)

| ID | Requirement |
|---|---|
| THM-01 | Six theme options: Elite Light, Premium Dark, Deep AMOLED, Cyber Neon, Soft Pastel, Auto System. |
| THM-02 | Theme is applied via a `data-theme` attribute on the `<html>` element. |
| THM-03 | Theme persists to `localStorage` key `ars_theme`. Default: `premium-dark`. |
| THM-04 | Theme changes apply instantly (no page reload required). |
| THM-05 | **Auto System**: Follows OS `prefers-color-scheme` media query. Resolves to `elite-light` (light) or `premium-dark` (dark). Reacts to live OS changes. |
| THM-06 | Theme selector shows visual preview swatches with gradient strips. Active theme shows a green "Active" badge. |

---

### §6.11 — Settings (SET)

| ID | Requirement |
|---|---|
| SET-01 | **Shop Profile**: Owner/Technician Name, Shop Name, Contact Number, Email, Address. Appears on invoices and WhatsApp messages. |
| SET-02 | **Password Change**: Updates the signed-in account's salted password hash via `updateCurrentPassword` (minimum 6 characters) or the legacy fallback password (minimum 4 characters), with current-password check and confirmation match. |
| SET-03 | **Appearance**: Theme selector (§6.10). |
| SET-04 | **License Management**: Status display, Installation ID (with copy button), activation form, deactivation (§6.8). |
| SET-05 | **License Plans**: Three pricing tiers displayed as cards — 1 Month (₹299/31 days), 6 Months (₹1,499/183 days, "Popular"), 1 Year (₹2,999/365 days, "Best Value"). Each has a "Buy via WhatsApp" CTA. |
| SET-06 | **Data & Backup**: Export and Import/Restore (§6.9). |
| SET-07 | Profile and password saves trigger a page reload after 500ms delay so all screens refresh with updated state. |
| SET-08 | Owner name and shop name are required fields (validated on profile save). |

---

## §7 — Data Model

### §7.1 — Repair Job (`RepairJob`)

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Internal unique ID: `{timestamp}-{random7}` |
| `job_id` | `string` | Display ID: `ARS-{YYYY}-{NNNN}` |
| `client_name` | `string` | Customer name (required) |
| `mobile_number` | `string` | Customer mobile (required) |
| `address` | `string?` | Customer address (optional) |
| `device_type` | `string` | `'Laptop' | 'Desktop' | <custom>` |
| `device_brand` | `string` | Brand name (required) |
| `device_model` | `string` | Model name (required) |
| `serial_number` | `string?` | Device serial (optional) |
| `repair_issue` | `string` | Issue description (required) |
| `repair_notes` | `string?` | Internal technician notes (optional) |
| `status` | `RepairStatus` | `'Pending' | 'Repaired' | 'Return'` |
| `repair_charge` | `number` | Labor charge in ₹ |
| `payment_status` | `PaymentStatus` | `'Paid' | 'Unpaid'` |
| `advance_paid` | `number` | Advance payment received in ₹ |
| `created_at` | `string` | Job creation/intake timestamp (ISO 8601) |
| `updated_at` | `string` | Last update timestamp (ISO 8601) |
| `job_products` | `JobProduct[]` | Parts/products attached to job |

### §7.2 — Job Product (`JobProduct`)

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Unique assignment ID |
| `job_id` | `string` | Reference to parent repair job |
| `product_id` | `string` | Reference to product in inventory |
| `name` | `string` | Product name (denormalized snapshot) |
| `price` | `number` | Price ₹ at time of assignment |
| `quantity` | `number` | Quantity used |

### §7.3 — Product (`Product`)

| Field | Type | Description |
|---|---|---|
| `id` | `string` | `prod-{timestamp}-{random7}` |
| `name` | `string` | Product name |
| `standard_price` | `number` | Default selling price in ₹ |
| `stock_level` | `number` | Current quantity in stock |
| `min_stock_alert` | `number` | Alert threshold |
| `created_at` | `string` | Product creation timestamp (ISO 8601) |

### §7.4 — Offline Account (`LocalAccount`) & Session (`AuthUser`)

| Field | Type | Description |
|---|---|---|
| `id` | `string` | Account ID: `usr_{timestamp}-{random7}` |
| `username` | `string` | Unique username (optional if `email` is provided) |
| `email` | `string` | Unique lowercase email (optional if `username` is provided) |
| `passwordHash` | `string` | Salted SHA-256 hex digest (`b64:` fallback if `crypto.subtle` unavailable) |
| `salt` | `string` | 12-byte random hex salt |
| `createdAt` | `string` | Account creation timestamp (ISO 8601) |

`AuthUser` exposes `{ id, username, email }` for the active session (`ars_current_user`).

### §7.5 — Shop Settings (`ShopSettings`)

| Field | Type | Description |
|---|---|---|
| `owner_name` | `string` | Owner / technician name |
| `shop_name` | `string` | Shop name |
| `shop_contact` | `string` | Contact phone number |
| `shop_email` | `string` | Email address |
| `shop_address` | `string` | Shop physical address |
| `demo_password` | `string` | Authentication password |

### §7.6 — localStorage Key Map

| Key | Content |
|---|---|
| `demo_session` | `"true"` / `"false"` — active session flag |
| `demo_password` | Legacy fallback password string (used only before registering an account) |
| `ars_accounts` | JSON array of `LocalAccount[]` |
| `ars_current_user` | JSON `AuthUser` object for active session |
| `demo_repair_jobs` | JSON array of `RepairJob[]` |
| `demo_products` | JSON array of `Product[]` |
| `ars_job_seq` | JSON `{ [year]: number }` monotonic job-ID sequence map |
| `owner_name` | Owner name string |
| `shop_name` | Shop name string |
| `shop_contact` | Contact number string |
| `shop_email` | Email string |
| `shop_address` | Address string |
| `ars_installation_id` | Installation ID string |
| `ars_license_key` | Base64-encoded license key |
| `ars_license_revoked` | `"true"` / `"false"` |
| `ars_printed_invoices` | JSON array of printed job IDs |
| `ars_deactivation_code` | Deactivation code string |
| `ars_theme` | Theme name string |
| `last_backup_time` | ISO timestamp of last backup |

### §7.7 — License Payload (`LicensePayload`)

| Field | Type | Description |
|---|---|---|
| `installationId` | `string` | Target installation ID |
| `expiry` | `number` | Unix timestamp (ms) of expiration |
| `plan` | `string` | Plan name |
| `signature` | `string` | Base64 ECDSA signature |
| `clientDetails` | `string?` | Optional client metadata |

### §7.8 — Deactivation Payload (`DeactivationPayload`)

| Field | Type | Description |
|---|---|---|
| `type` | `'deactivation'` | Payload type discriminator |
| `oldInstallationId` | `string` | The deactivated installation |
| `oldLicenseKey` | `string` | The deactivated key |
| `deactivatedAt` | `string` | ISO timestamp of deactivation |

### §7.9 — Backup Data (`BackupData`)

| Field | Type | Description |
|---|---|---|
| `version` | `string` | Backup format version (`"1.0.0"`) |
| `timestamp` | `string` | ISO timestamp of backup creation |
| `appName` | `string` | `"ARS Computer Repair Service"` |
| `data.repair_jobs` | `RepairJob[]` | All repair jobs |
| `data.products` | `Product[]` | All inventory products |
| `data.settings` | `ShopSettings` | Shop configuration (`demo_password` redacted to `""` on export) |
| `data.license.installation_id` | `string` | Installation ID |
| `data.license.license_key` | `string | null` | Active license key |
| `data.license.printed_invoices` | `string[]` | Printed invoice job IDs |
| `data.accounts` | `LocalAccount[]?` | Registered offline accounts |

### §7.10 — Computed Aggregates

#### Client Aggregate (`ClientAggregate`)
Computed at runtime (not stored). Derived from repair jobs grouped by `{name_lower}_{normalized_phone}`.

| Field | Type | Description |
|---|---|---|
| `name` | `string` | Client name |
| `mobile` | `string` | Mobile number |
| `address` | `string?` | Address (from first job with an address) |
| `totalJobs` | `number` | Count of repair jobs |
| `totalRevenue` | `number` | Sum of `getJobTotal()` across all jobs |
| `jobs` | `RepairJob[]` | All associated repair jobs |

---

## §8 — Application Architecture

### §8.1 — Routing (HashRouter)

| Route | Page | Auth Required | Lazy-Loaded |
|---|---|---|---|
| `/login` | LoginPage (Sign In mode) | No | Yes |
| `/register` | LoginPage (Register mode) | No | Yes |
| `/` (index) | DashboardPage | Yes | Yes |
| `/repairs` | RepairsPage | Yes | Yes |
| `/repairs/new` | RepairFormPage | Yes | Yes |
| `/repairs/edit/:id` | RepairFormPage | Yes | Yes |
| `/inventory` | InventoryPage | Yes | Yes |
| `/clients` | ClientsPage | Yes | Yes |
| `/invoice/:id` | InvoicePage | Yes | Yes |
| `/settings` | SettingsPage | Yes | Yes |
| `*` (catch-all) | Redirect to `/` | — | — |

- All authenticated pages are lazy-loaded with `React.lazy()` and wrapped in `<Suspense>` with a spinner fallback.
- Uses `HashRouter` for static-site compatibility (Cloudflare Pages).

### §8.2 — Application Shell Layout

| Component | Description |
|---|---|
| **Sidebar** | Persistent navigation: Dashboard, Repairs, Inventory, Clients, Settings, Logout. SVG `BrandLogo` mark and label ("ARS Repair / Service Manager"). |
| **Top Bar** | Page title (`<div>`, preserving one `<h1>` per page), global search form with `/` hotkey. Mobile menu toggle. |
| **Content Area** | `<Outlet />` renders the active route's page component. |
| **Mobile Behavior** | Sidebar collapses to an overlay below 1024px (`max-width: 1023px`). Backdrop click and route change close it. |

### §8.3 — Context Providers

| Provider | Purpose |
|---|---|
| `AuthProvider` | Manages authentication state (`isAuthenticated`, `currentUser`, `login()`, `register()`, `logout()`). Wraps the entire application in `main.tsx`. |
| `ThemeProvider` | Manages active theme (`theme`, `setTheme()`). Applies `data-theme` on `<html>`. Wraps the entire application. |

### §8.4 — Service Layer

| Service | Responsibility |
|---|---|
| `storageService` | Single abstraction over `localStorage`. Keys, defaults, boolean-returning raw/JSON writes with quota error notifications, domain-typed accessors, ID generation, Base64 helpers. |
| `authService` | Offline account registration (`registerAccount`), salted SHA-256 password hashing, login verification (`authenticateAccount`), legacy fallback detection, and password updates (`updateCurrentPassword`). |
| `repairService` | Job CRUD, monotonic display ID generation (`ARS-YYYY-NNNN`), financial calculations (`getJobTotal`, `getJobBalance`), stock sync (deduct/restore), status/payment cycling. |
| `productService` | Product CRUD and low-stock/healthy-stock predicates (`isLowStock`, `isHealthyStock`). |
| `whatsappService` | Phone normalization, `wa.me` URL building, message templates (intake, completion, invoice summary), license purchase message. |
| `licenseService` | ECDSA public key import, license key encode/decode, signature verification, Installation ID generation, status resolution, activation/deactivation, trial invoice counting. |
| `backupService` | Backup building, filename generation, export (browser download), file reading/validation, restore. |

---

## §9 — Pricing & License Plans

| Plan | Price (₹) | Duration | Tag |
|---|---|---|---|
| 1 Month License | ₹299 | 31 days | — |
| 6 Months License | ₹1,499 | 183 days | Popular |
| 1 Year License | ₹2,999 | 365 days | Best Value |

---

## §10 — UI / UX Requirements

### §10.1 — Visual Design

| ID | Requirement |
|---|---|
| UI-01 | Responsive sidebar-based layout. Sidebar collapses to overlay on mobile/tablet (< 1024px). |
| UI-02 | Custom vanilla CSS with CSS custom properties (variables) for theming. |
| UI-03 | Design system includes reusable UI components: `Button` (primary, ghost, danger, secondary, on-dark, plus `.btn-field` input-matched buttons), `Card` (base, pricing, pricing-featured), `Input` (standard, search-pill), `Badge` (green, green-soft, orange, purple, popular). |
| UI-04 | Toast notifications via `react-hot-toast` positioned at top-right. Toast styling uses theme CSS variables. |
| UI-05 | Modal dialogs use a backdrop overlay with click-to-dismiss. Content stops propagation. |
| UI-06 | Auth page (`#/login` & `#/register`) uses a responsive split-panel shell with an emerald brand showcase on desktop, custom SVG `BrandLogo`, and theme-aware card surface. |
| UI-07 | Lucide React icons used throughout for consistent iconography. |
| UI-08 | Custom SVG `BrandLogo` and `WhatsAppIcon` components for consistent branding and messaging CTAs. |

### §10.2 — Responsive Behavior

| Breakpoint | Behavior |
|---|---|
| < 1024px | Sidebar collapses to hamburger-triggered overlay; grid columns step down cleanly. |
| < 860px | Auth split-panel hero collapses into a compact mobile brand header inside the auth card. |
| Grid responsive | KPI cards, job cards, pricing cards, and product tables adapt column count. |
| Forms | 2-column grid fields collapse to single column on narrow viewports. |

### §10.3 — Print Styles

| ID | Requirement |
|---|---|
| UI-09 | `@media print` rules hide all non-invoice elements. |
| UI-10 | Invoice renders on white background regardless of active theme. |
| UI-11 | Elements with class `no-print` are hidden during printing. |

---

## §11 — Security Requirements (SEC)

| ID | Requirement |
|---|---|
| SEC-01 | No secrets, passwords, API keys, or tokens are exposed in the client bundle beyond the ECDSA public key (which is designed to be public). |
| SEC-02 | The private signing key exists only in the separate admin issuer console, never in the client. |
| SEC-03 | License verification uses Web Crypto API with ECDSA P-256 — not a custom or weak crypto implementation. |
| SEC-04 | Registered account passwords use a per-account 12-byte random salt and Web Crypto `SHA-256` digest in `localStorage` (`ars_accounts`); legacy `demo_password` fallback is redacted on backup export. |
| SEC-05 | All external links (`wa.me`, etc.) use `rel="noopener noreferrer"` and open in new tabs. |
| SEC-06 | JSON import/restore validates structure before applying data. |
| SEC-07 | `localStorage` operations are wrapped in try/catch for graceful failure on quota exceeded or unavailability. |
| SEC-08 | Base64 encoding/decoding uses `TextEncoder`/`TextDecoder` for unicode-safe handling (supports emoji, Devanagari, etc.). |

---

## §12 — Reliability Requirements (REL)

| ID | Requirement |
|---|---|
| REL-01 | All `localStorage` reads gracefully handle missing keys by returning defaults. |
| REL-02 | All JSON parsing is wrapped in try/catch with fallback values. |
| REL-03 | Array reads validate `Array.isArray()` before returning. |
| REL-04 | Invalid/tampered/expired license keys are cleared and fall through to trial/expired; when `crypto.subtle` is unavailable on plain HTTP LAN origins, saved keys are left intact. |
| REL-05 | Missing inventory products during stock restore are silently skipped (including ad-hoc custom parts). |
| REL-06 | `localStorage.setItem()` failures (quota full) return `false` and emit an `ars:storage-error` event so the UI alerts the user instead of failing silently. |

---

## §13 — Performance Requirements (PERF)

| ID | Requirement |
|---|---|
| PERF-01 | All authenticated pages are lazy-loaded (code-split) via `React.lazy()`. |
| PERF-02 | Dashboard computations (KPIs, revenue, stock alerts) use `useMemo` for memoization. |
| PERF-03 | Service functions read directly from `localStorage` (no in-memory caching layer) for simplicity — acceptable for the expected data volume (< 10,000 records). |
| PERF-04 | ECDSA public key is cached after first import (`cachedCryptoKey`) to avoid repeated key imports. |
| PERF-05 | Vite production build produces minified, tree-shaken bundles for optimal load time. |

---

## §14 — Deployment & Build (DEP)

| ID | Requirement |
|---|---|
| DEP-01 | Build: `tsc -b && vite build` produces a `dist/` folder. |
| DEP-02 | Development: `vite` dev server on `http://localhost:5173`. |
| DEP-03 | Preview: `wrangler pages dev dist` for local Cloudflare Pages testing. |
| DEP-04 | Deploy: `npm run build && wrangler pages deploy dist` to Cloudflare Pages. |
| DEP-05 | The app is a fully static SPA — no server-side rendering, no API routes. |
| DEP-06 | `HashRouter` ensures client-side routing works on any static hosting without server-side rewrite rules. |

---

## §15 — Financial Calculations

| Calculation | Formula |
|---|---|
| Parts Total | `Σ(part.price × part.quantity)` for all `job_products` |
| Grand Total | `repair_charge + Parts Total` |
| Balance Due | `Grand Total − advance_paid` |
| Client Total Revenue | `Σ(getJobTotal(job))` for all jobs belonging to the client |
| Unpaid Balance (Dashboard KPI) | `Σ(getJobBalance(job))` for all jobs where `payment_status === 'Unpaid'` |

---

## §16 — Glossary

| Term | Definition |
|---|---|
| **ARS** | Application brand prefix. Used in job IDs (`ARS-YYYY-NNNN`), installation IDs (`ARS-INST-…`), deactivation codes (`ARS-DEACT-…`). |
| **Job** | A repair job — the core entity representing a device brought in for service. |
| **Job Product** | A denormalized snapshot of an inventory product attached to a specific repair job. |
| **Installation ID** | A unique identifier for a browser/machine installation, used to bind license keys. |
| **License Key** | A Base64-encoded, ECDSA-signed payload authorizing full application features. |
| **Deactivation Code** | A code generated when a license is deactivated, used by the admin to re-issue. |
| **Trial Mode** | Default state allowing job creation but limiting invoice printing to 3 unique jobs. |
| **Stock Sync** | Automatic inventory stock deduction on job creation and restoration on job deletion/update. |

---

## §17 — Appendix

### §17.1 — File Structure

```
ARS Computer Repair Service/
├── index.html                  # Vite entry point
├── package.json                # Dependencies & scripts
├── vite.config.ts              # Vite configuration
├── tsconfig.json               # TypeScript project references
├── tsconfig.app.json           # App TypeScript config
├── tsconfig.node.json          # Node TypeScript config
├── eslint.config.js            # ESLint configuration
├── public/                     # Static assets (BrandLogo favicon.svg)
├── dist/                       # Production build output
└── src/
    ├── main.tsx                # App bootstrap (providers)
    ├── App.tsx                 # Root router (lazy routes + storage quota listener)
    ├── index.css               # Global styles & CSS variables
    ├── vite-env.d.ts           # Vite type declarations
    ├── types/
    │   └── index.ts            # Centralized type definitions
    ├── contexts/
    │   ├── AuthContext.tsx     # Authentication provider
    │   └── ThemeContext.tsx    # Theme provider
    ├── services/
    │   ├── storageService.ts   # localStorage abstraction
    │   ├── authService.ts      # Offline accounts & salted SHA-256 auth
    │   ├── repairService.ts    # Job CRUD, monotonic IDs & financials
    │   ├── productService.ts   # Product CRUD & stock predicates
    │   ├── whatsappService.ts  # WhatsApp templates & URLs
    │   ├── licenseService.ts   # ECDSA licensing
    │   └── backupService.ts    # Backup export/import
    ├── components/
    │   ├── Layout.tsx          # App shell (sidebar + topbar)
    │   ├── ProtectedRoute.tsx  # Auth guard
    │   ├── KPICard.tsx         # Dashboard KPI card
    │   ├── RevenueChart.tsx    # Dashboard revenue chart
    │   ├── ActivityTimeline.tsx # Dashboard activity feed
    │   ├── StockAlerts.tsx     # Dashboard stock alerts
    │   ├── ProductPicker.tsx   # Job part attachment & inline custom parts
    │   ├── WhatsAppTemplates.tsx # Template chooser modal
    │   ├── InvoicePrintTemplate.tsx # Print-ready invoice
    │   ├── LicenseActivation.tsx    # License management UI
    │   ├── icons/              # BrandLogo.tsx, WhatsAppIcon.tsx
    │   └── ui/                 # Badge, Button, Card, Input, Tabs
    ├── pages/
    │   ├── LoginPage.tsx       # Split-panel Sign In & Register
    │   ├── DashboardPage.tsx   # Dashboard & KPIs
    │   ├── RepairsPage.tsx     # Service queue listing
    │   ├── RepairFormPage.tsx  # Create/edit repair job
    │   ├── InventoryPage.tsx   # Inventory management
    │   ├── ClientsPage.tsx     # Client directory (CRM)
    │   ├── InvoicePage.tsx     # Invoice preview & print
    │   └── SettingsPage.tsx    # All settings sections
    └── styles/
        ├── ui.css              # UI component styles
        └── invoice.css         # Invoice print styles
```

### §17.2 — ID Format Reference

| Entity | Format | Example |
|---|---|---|
| Account ID | `usr_{timestamp}-{random7}` | `usr_1765412000000-k4p9x2m` |
| Internal Job ID | `{timestamp}-{random7}` | `1721654400000-a3b2c1d` |
| Display Job ID | `ARS-{YYYY}-{NNNN}` | `ARS-2026-0001` |
| Product ID | `prod-{timestamp}-{random7}` | `prod-1721654400000-x9y8z7w` |
| Job-Product ID | `jp-{timestamp}-{random7}` | `jp-1721654400000-m4n5o6p` |
| Custom Part Product ID | `custom-{timestamp}-{random7}` | `custom-1765412000000-r8t2v1q` |
| Installation ID | `ARS-INST-{XXXX}-{XXXX}-{XXXX}` | `ARS-INST-AB3D-EF7G-HJ9K` |
| Deactivation Code | `ARS-DEACT-{Base64}` | `ARS-DEACT-eyJ0eXBlIjoi…` |
| Backup Filename | `ARS-Backup-{YYYY-MM-DD}.json` | `ARS-Backup-2026-12-11.json` |

### §17.3 — Current Project Stats & Verification

| Check / Inventory | Status / Count |
|---|---|
| Source & Asset Files | `41` files in `src/` + `1` in `public/` |
| Routes / Lazy Pages | `10` routes / `8` page components |
| Services / Contexts | `7` services / `2` React contexts |
| UI Components | `17` (`src/components/`) |
| TypeScript & Bundle (`npm run build`) | Passing (`tsc -b && vite build`) |
| Linter (`npm run lint`) | Passing (`eslint .`, 0 errors) |

---

*End of Production Requirement Document*
