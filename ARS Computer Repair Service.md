# ARS Computer Repair Service — Production Requirements Document (PRD)

**Document Version:** 1.0  
**Date:** 2 June 2026  
**Application Name:** ARS Computer Repair Service  
**Application Version:** 1.0.0  
**Product Owner:** ARS (Asymmetric Repair Service)

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Product Vision & Goals](#2-product-vision--goals)
3. [Target Audience](#3-target-audience)
4. [Technology Stack](#4-technology-stack)
5. [System Architecture](#5-system-architecture)
6. [Feature Requirements](#6-feature-requirements)
   - 6.1 [Authentication & Access Control](#61-authentication--access-control)
   - 6.2 [Dashboard](#62-dashboard)
   - 6.3 [Repair Job Management](#63-repair-job-management)
   - 6.4 [Inventory & Parts Management](#64-inventory--parts-management)
   - 6.5 [Client Directory](#65-client-directory)
   - 6.6 [Invoicing & Print System](#66-invoicing--print-system)
   - 6.7 [WhatsApp Integration](#67-whatsapp-integration)
   - 6.8 [License Management System (ARS)](#68-license-management-system-ars)
   - 6.9 [Backup & Data Portability](#69-backup--data-portability)
   - 6.10 [Theming & Visual Customization](#610-theming--visual-customization)
   - 6.11 [Settings & Configuration](#611-settings--configuration)
7. [Data Model & Schemas](#7-data-model--schemas)
8. [Routing & Navigation](#8-routing--navigation)
9. [Licensing & Monetization Model](#9-licensing--monetization-model)
10. [Non-Functional Requirements](#10-non-functional-requirements)
11. [UI/UX Design Requirements](#11-uiux-design-requirements)
12. [Deployment & Distribution](#12-deployment--distribution)
13. [Companion Tool: ARS License Issuer Console](#13-companion-tool-ars-license-issuer-console)
14. [File Manifest & Project Structure](#14-file-manifest--project-structure)
15. [Glossary](#15-glossary)

---

## 1. Executive Summary

The **ARS Computer Repair Service** is a comprehensive, client-side repair shop management system designed for small-to-medium computer repair businesses, primarily targeting the Indian market. The application is a single-page application (SPA) that runs entirely in the browser with all data persisted to `localStorage`, requiring zero server infrastructure.

The system manages the complete repair lifecycle: customer intake, device tracking, diagnostics, parts management with automated stock deduction, financial ledger (labor + parts), invoice generation & printing, and customer communication via WhatsApp. It includes a cryptographic ECDSA P-256 license management system, multi-theme visual customization, and JSON-based backup/restore functionality.

A companion **ARS License Issuer Console** (standalone HTML file) is included for the license administrator to generate, transfer, and manage license keys using the private half of the ECDSA keypair.

---

## 2. Product Vision & Goals

### Vision
Provide a zero-infrastructure, offline-capable, professional-grade repair shop management tool that a single technician or small team can deploy instantly — with no cloud dependencies, no databases to configure, and no recurring SaaS costs beyond a one-time or periodic license fee.

### Goals
| # | Goal | Metric |
|---|------|--------|
| G1 | Eliminate paper-based repair tracking | 100% digital job recording from day one |
| G2 | Enable professional invoicing | Print-ready invoices with itemized labor + parts |
| G3 | Automate inventory management | Real-time stock deduction on part assignment; low-stock alerts |
| G4 | Streamline customer communication | One-tap WhatsApp messages (intake, completion, invoice summary) |
| G5 | Ensure data portability | Full JSON backup/restore with validation |
| G6 | Monetize via asymmetric licensing | ECDSA P-256 signed license keys with trial-to-paid conversion |
| G7 | Deliver premium UX across devices | 6 visual themes, responsive layout, micro-animations |

---

## 3. Target Audience

| Persona | Description | Key Needs |
|---------|-------------|-----------|
| **Independent Technician** | Solo laptop/desktop repair professional | Simple job tracking, invoicing, WhatsApp messaging |
| **Small Repair Shop Owner** | 1–5 technicians, storefront operation | Inventory management, client CRM, financial overview |
| **Mobile Repair Technician** | On-the-go repairs at customer locations | Mobile-responsive interface, quick job creation |

**Geographic Focus:** India (currency ₹, WhatsApp country code +91, Indian number formatting `en-IN`).

---

## 4. Technology Stack

### Frontend Application

| Layer | Technology | Version |
|-------|-----------|---------|
| **Framework** | React | 19.2.6 |
| **Language** | TypeScript | ~6.0.2 |
| **Build Tool** | Vite | 8.0.12 |
| **Routing** | React Router DOM | 7.16.0 |
| **Icons** | Lucide React | 1.17.0 |
| **Notifications** | React Hot Toast | 2.6.0 |
| **Styling** | Vanilla CSS (single `index.css`, ~55KB) | — |
| **Data Storage** | Browser `localStorage` | — |
| **Cryptography** | Web Crypto API (ECDSA P-256 + SHA-256) | — |
| **Linting** | ESLint | 10.3.0 |
| **React Compiler** | Disabled (optional) | — |

### Companion Tool (License Issuer)
| Layer | Technology |
|-------|-----------|
| **Format** | Single self-contained HTML file |
| **Cryptography** | Web Crypto API (ECDSA P-256 — private key operations) |
| **Data Storage** | Browser `localStorage` |
| **Styling** | Inline `<style>` with Inter font |

---

## 5. System Architecture

### High-Level Architecture

```
┌───────────────────────────────────────────────────────────────┐
│                      Browser Runtime                          │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │                   React SPA (Vite)                      │  │
│  │  ┌──────────┐  ┌──────────┐  ┌───────────────────────┐ │  │
│  │  │  Pages   │  │Components│  │      Contexts         │ │  │
│  │  │ (8 pages)│  │(10 comps)│  │ AuthCtx · ThemeCtx    │ │  │
│  │  └────┬─────┘  └────┬─────┘  └───────────┬───────────┘ │  │
│  │       │              │                     │             │  │
│  │  ┌────┴──────────────┴─────────────────────┴──────────┐ │  │
│  │  │               Service Layer (6 services)           │ │  │
│  │  │ repairService · productService · licenseService    │ │  │
│  │  │ storageService · backupService · whatsappService   │ │  │
│  │  └────────────────────────┬───────────────────────────┘ │  │
│  │                           │                              │  │
│  │  ┌────────────────────────┴───────────────────────────┐ │  │
│  │  │              localStorage (Browser)                │ │  │
│  │  │  repair_jobs · products · settings · license · etc │ │  │
│  │  └────────────────────────────────────────────────────┘ │  │
│  └─────────────────────────────────────────────────────────┘  │
│                                                               │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │        Web Crypto API (ECDSA P-256 Verification)        │  │
│  └─────────────────────────────────────────────────────────┘  │
└───────────────────────────────────────────────────────────────┘

┌───────────────────────────────────────────────────────────────┐
│               ARS License Issuer Console                      │
│          (Standalone HTML — Admin-only Tool)                   │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │     Web Crypto API (ECDSA P-256 Private Key Signing)    │  │
│  └─────────────────────────────────────────────────────────┘  │
└───────────────────────────────────────────────────────────────┘
```

### Data Flow: License Lifecycle

```
Admin (Issuer Console)                     Client (React App)
─────────────────────                     ──────────────────
     │                                         │
     │  1. Client shares Installation ID       │
     │  ◄──────────────────────────────────────┤
     │                                         │
     │  2. Admin signs license key             │
     │     (ECDSA P-256 Private Key)           │
     │                                         │
     │  3. Sends Base64 license key            │
     ├────────────────────────────────────────►│
     │                                         │
     │                    4. Client verifies    │
     │                       (ECDSA P-256      │
     │                        Public Key)      │
     │                                         │
     │                    5. Stores key in      │
     │                       localStorage      │
```

### Service Layer Architecture

| Service | Responsibilities | Dependencies |
|---------|-----------------|--------------|
| `storageService` | All `localStorage` CRUD, key constants, generic helpers | None |
| `repairService` | Job CRUD, Job ID generation (`ARS-YYYY-NNNN`), stock sync, financial calculations | `storageService` |
| `productService` | Product CRUD, low/healthy stock filtering | `storageService` |
| `licenseService` | License verification (ECDSA), activation, deactivation, status resolution, trial enforcement | `storageService`, Web Crypto API |
| `backupService` | Export/import/validate/restore backup JSON files | `storageService` |
| `whatsappService` | WhatsApp message template generation (intake, completion, invoice summary), URL generation | `storageService`, `repairService` |

---

## 6. Feature Requirements

### 6.1 Authentication & Access Control

| ID | Requirement | Priority |
|----|-------------|----------|
| AUTH-01 | Password-based local authentication (no email verification — email field is cosmetic) | P0 |
| AUTH-02 | Default password: `password` — changeable via Settings | P0 |
| AUTH-03 | Session persisted to `localStorage` key `demo_session` as boolean `"true"/"false"` | P0 |
| AUTH-04 | Login page with animated background circles (decorative), shake animation on failure | P1 |
| AUTH-05 | Protected routes redirect unauthenticated users to `/login` | P0 |
| AUTH-06 | Logout clears session and redirects to `/login` | P0 |
| AUTH-07 | Simulated 300ms login delay for UX polish | P2 |

**Context System:**
- `AuthContext` provides `isAuthenticated`, `login(password)`, `logout()`.
- `ProtectedRoute` component wraps all non-login routes.

---

### 6.2 Dashboard

| ID | Requirement | Priority |
|----|-------------|----------|
| DASH-01 | Time-based greeting: "Good Morning/Afternoon/Evening, {Owner Name} 👋" | P1 |
| DASH-02 | 4 KPI cards: Total Today, Pending Repairs, Completed Today, Unpaid Balance | P0 |
| DASH-03 | Revenue chart component (`RevenueChart`) showing job revenue over time | P0 |
| DASH-04 | Activity timeline (`ActivityTimeline`) showing recent job actions | P1 |
| DASH-05 | Stock alerts section (`StockAlerts`) — low-stock and healthy-stock indicators | P0 |
| DASH-06 | Global search bar with `/` hotkey trigger and `Escape` to close | P1 |
| DASH-07 | Search submits to Repairs page with query parameter `?search=...` | P1 |

**KPI Calculations:**
- **Total Today:** Jobs where `created_at` date matches today.
- **Pending Repairs:** Jobs with `status === 'Pending'`.
- **Completed Today:** Jobs with `status === 'Repaired'` AND `updated_at` date matches today.
- **Unpaid Balance:** Sum of `(getJobTotal(job) - job.advance_paid)` for all jobs with `payment_status === 'Unpaid'`.

---

### 6.3 Repair Job Management

#### 6.3.1 Job Listing (Service Queue)

| ID | Requirement | Priority |
|----|-------------|----------|
| REP-01 | Display all repair jobs sorted by `created_at` descending (newest first) | P0 |
| REP-02 | Search filter: client name, job ID, device type/brand/model, serial number, mobile number | P0 |
| REP-03 | Status filter dropdown: All / Pending / Repaired / Return | P0 |
| REP-04 | Payment filter dropdown: All / Paid / Unpaid | P0 |
| REP-05 | Collapsible filters bar toggled by "Filters" button | P1 |
| REP-06 | Job card displays: job_id, status badge (clickable to cycle), payment badge (clickable to toggle), client name/mobile, device info, issue description, total, balance | P0 |
| REP-07 | Quick actions per job: Edit, Invoice, WhatsApp, Delete (with confirmation dialog) | P0 |
| REP-08 | Empty state with illustration when no jobs exist | P1 |
| REP-09 | License-gated: job creation blocked when license status is `expired` or `revoked` | P0 |

**Status Cycle:** Clicking status badge cycles `Pending → Repaired → Return → Pending`.
**Payment Toggle:** Clicking payment badge toggles `Paid ⟷ Unpaid`.

#### 6.3.2 Job Creation & Editing

| ID | Requirement | Priority |
|----|-------------|----------|
| REP-10 | Multi-section form: Client Details, Device Information, Diagnostics & Components, Capital Ledger & Workflow | P0 |
| REP-11 | Required fields: Customer Name, Mobile Number, Brand, Model, Repair Issue | P0 |
| REP-12 | Optional fields: Address, Serial Number, Repair Notes | P1 |
| REP-13 | Device type selector: Laptop / Desktop / Custom (with free-text input) | P0 |
| REP-14 | Date option: Current Date (default) or Custom Date picker | P1 |
| REP-15 | Product Picker component for attaching inventory parts to jobs | P0 |
| REP-16 | Real-time ledger summary: Labor Charge + Parts Total = Grand Total − Advance Paid = Balance Due | P0 |
| REP-17 | Status selector: Pending / Repaired / Return | P0 |
| REP-18 | Payment status selector: Unpaid / Paid | P0 |
| REP-19 | Edit mode loads existing job data via URL param `:id` | P0 |
| REP-20 | Stock auto-deducted on job creation; stock restored+re-deducted on edit; stock restored on deletion | P0 |

**Job ID Format:** `ARS-{YEAR}-{4-digit sequence}` (e.g., `ARS-2026-0001`).
**Internal ID Format:** `{timestamp}-{random7chars}` (e.g., `1717300000000-abc1234`).

---

### 6.4 Inventory & Parts Management

| ID | Requirement | Priority |
|----|-------------|----------|
| INV-01 | Full CRUD for products (create, read, update, delete) | P0 |
| INV-02 | Product fields: Name, Standard Price (₹), Stock Level, Minimum Stock Alert threshold | P0 |
| INV-03 | Low-stock detection: `stock_level <= min_stock_alert` | P0 |
| INV-04 | Healthy-stock detection: `stock_level > min_stock_alert` | P1 |
| INV-05 | Product Picker autocomplete in Repair Form — select from inventory with quantity | P0 |
| INV-06 | Stock auto-deduction on job creation and edit | P0 |
| INV-07 | Stock auto-restoration on job deletion or part removal from job | P0 |
| INV-08 | Product ID format: `prod-{timestamp}-{random7chars}` | P2 |

**Product-to-Job Relationship (`JobProduct`):**

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique identifier |
| `job_id` | string | Associated repair job ID |
| `product_id` | string | Reference to product in inventory |
| `name` | string | Product name (denormalized snapshot) |
| `price` | number | Price at time of assignment (₹) |
| `quantity` | number | Quantity used |

---

### 6.5 Client Directory

| ID | Requirement | Priority |
|----|-------------|----------|
| CLI-01 | Auto-aggregated from repair jobs — no separate client creation needed | P0 |
| CLI-02 | Client identity key: `{name_lowercase}_{mobile_number}` | P0 |
| CLI-03 | Display: avatar (first letter), name, mobile, total jobs, total revenue (₹) | P0 |
| CLI-04 | Expandable card showing: address, full repair history sorted by date descending | P0 |
| CLI-05 | Quick actions: Call (tel: link), WhatsApp (wa.me link) | P0 |
| CLI-06 | Per-job WhatsApp template picker (intake, completion, invoice summary) | P1 |
| CLI-07 | Search filter by name or mobile number | P0 |
| CLI-08 | Empty state when no clients exist | P1 |

---

### 6.6 Invoicing & Print System

| ID | Requirement | Priority |
|----|-------------|----------|
| INV-P01 | Invoice page at `/invoice/:id` | P0 |
| INV-P02 | Print-optimized template (CSS `@media print`) | P0 |
| INV-P03 | Invoice header: shop name, address, contact, email | P0 |
| INV-P04 | Invoice metadata: invoice number (= job_id), date, status | P0 |
| INV-P05 | "Bill To" section: client name, phone, address | P0 |
| INV-P06 | Device details: type, brand, model, serial number, issue | P0 |
| INV-P07 | Itemized table: line item #, description, quantity, unit price, amount | P0 |
| INV-P08 | First line item is always "Labor / Repair Charge" | P0 |
| INV-P09 | Subsequent line items are attached parts from inventory | P0 |
| INV-P10 | Totals section: Subtotal, Advance Paid (negative), Balance Due | P0 |
| INV-P11 | Footer: "Thank you" message + payment status | P1 |
| INV-P12 | "PAID" watermark overlay when payment_status is "Paid" | P1 |
| INV-P13 | Printed invoice job_id tracked in `ars_printed_invoices` array (for trial limit counting) | P0 |
| INV-P14 | License-gated: printing blocked when license status is `expired` or `revoked` | P0 |

---

### 6.7 WhatsApp Integration

| ID | Requirement | Priority |
|----|-------------|----------|
| WA-01 | Generate WhatsApp `wa.me` URLs with pre-filled messages | P0 |
| WA-02 | Phone number normalization: strip non-digits, prepend `91` if not already present | P0 |
| WA-03 | **Intake Template:** Shop name, greeting, device info, job ID, issue description | P0 |
| WA-04 | **Completion Template:** Shop name, congratulations, device info, final amount, balance info, pickup instructions | P0 |
| WA-05 | **Invoice Summary Template:** Shop name, customer/job/device info, labor, itemized parts, total, advance, balance, payment status | P0 |
| WA-06 | Currency formatted as `₹{amount}` with `en-IN` locale | P1 |
| WA-07 | Template picker modal in Clients page for per-job message selection | P1 |
| WA-08 | Direct WhatsApp link on each job card in Repairs page | P1 |
| WA-09 | "Buy via WhatsApp" feature in Settings for license purchase flow — sends shop details + installation ID to admin WhatsApp number `917020393676` | P1 |

---

### 6.8 License Management System (ARS)

#### 6.8.1 Cryptographic Foundation

| Aspect | Detail |
|--------|--------|
| **Algorithm** | ECDSA (Elliptic Curve Digital Signature Algorithm) |
| **Curve** | P-256 (NIST) |
| **Hash** | SHA-256 |
| **Key Format** | JWK (JSON Web Key) |
| **Client** | Public key only — verify operations |
| **Issuer** | Private + Public keys — sign + verify operations |

#### 6.8.2 License Lifecycle

| ID | Requirement | Priority |
|----|-------------|----------|
| LIC-01 | Auto-generated Installation ID on first use: `ARS-INST-{4chars}-{4chars}-{4chars}` | P0 |
| LIC-02 | License key = Base64-encoded JSON containing: `installationId`, `expiry`, `plan`, `signature` | P0 |
| LIC-03 | Signature computed over: `{installationId}|{expiry}|{plan}` | P0 |
| LIC-04 | Verification checks: valid JSON, required fields present, installation ID match, cryptographic signature valid, not expired | P0 |
| LIC-05 | License activation stores key in localStorage | P0 |
| LIC-06 | License deactivation: revokes license, generates deactivation code `ARS-DEACT-{base64_payload}`, locks machine | P0 |
| LIC-07 | Deactivation payload contains: type, oldInstallationId, oldLicenseKey, deactivatedAt timestamp | P0 |
| LIC-08 | Revoked machines cannot activate new licenses (only re-activation via admin transfer) | P0 |

#### 6.8.3 License Status Resolution

```
                    ┌─── isLicenseRevoked() ───► REVOKED
                    │
getLicenseStatus() ─┤─── savedKey valid ────────► LICENSED
                    │    savedKey invalid ───────► (clear key, fall through)
                    │
                    │─── invoicesPrinted >= 3 ──► EXPIRED (trial exhausted)
                    │
                    └─── else ──────────────────► TRIAL
```

| Status | Can Create Jobs | Can Print Invoices |
|--------|-----------------|-------------------|
| `licensed` | ✅ | ✅ |
| `trial` | ✅ | ✅ (up to 3 invoices) |
| `expired` | ❌ | ❌ |
| `revoked` | ❌ | ❌ |

**Trial Limit:** 3 printed invoices (tracked by unique `job_id` in `ars_printed_invoices` array).

---

### 6.9 Backup & Data Portability

| ID | Requirement | Priority |
|----|-------------|----------|
| BAK-01 | Export complete backup as JSON file: `ARS-Backup-{YYYY-MM-DD}.json` | P0 |
| BAK-02 | Backup includes: version, timestamp, appName, repair_jobs, products, settings, license info | P0 |
| BAK-03 | Import validation: checks for valid JSON object, version field, appName match (`ARS Computer Repair Service`), repair_jobs/products arrays | P0 |
| BAK-04 | Restore replaces all current data (with confirmation dialog) | P0 |
| BAK-05 | Restore reloads page after completion | P0 |
| BAK-06 | Last backup timestamp displayed in Settings | P1 |
| BAK-07 | Backup does NOT include theme preference (theme is a local-only preference) | P2 |

**Backup Schema:**

```json
{
  "version": "1.0.0",
  "timestamp": "ISO 8601 string",
  "appName": "ARS Computer Repair Service",
  "data": {
    "repair_jobs": [ /* RepairJob[] */ ],
    "products": [ /* Product[] */ ],
    "settings": {
      "owner_name": "string",
      "shop_name": "string",
      "shop_contact": "string",
      "shop_email": "string",
      "shop_address": "string",
      "demo_password": "string"
    },
    "license": {
      "installation_id": "string",
      "license_key": "string | null",
      "printed_invoices": [ "string[]" ]
    }
  }
}
```

---

### 6.10 Theming & Visual Customization

| ID | Requirement | Priority |
|----|-------------|----------|
| THM-01 | 6 theme options selectable in Settings | P1 |
| THM-02 | Theme persisted to localStorage key `ars_theme` | P1 |
| THM-03 | Theme applied via `data-theme` attribute on `<html>` element | P1 |
| THM-04 | Auto System theme follows OS `prefers-color-scheme` media query | P2 |
| THM-05 | Live theme switching without page reload | P1 |

**Available Themes:**

| Theme Key | Label | Description |
|-----------|-------|-------------|
| `elite-light` | Elite Light | Clean, professional layout |
| `premium-dark` | Premium Dark | Sleek dark blue highlights (default) |
| `deep-amoled` | Deep AMOLED | Pure black for OLED screens |
| `cyber-neon` | Cyber Neon | Cyan & pink retro glow |
| `soft-pastel` | Soft Pastel | Warm lavender tones |
| `auto-system` | Auto System | Follows OS preference (resolves to `elite-light` or `premium-dark`) |

---

### 6.11 Settings & Configuration

| ID | Requirement | Priority |
|----|-------------|----------|
| SET-01 | **Shop Profile:** Owner/Technician name, Shop name, Contact number, Email, Address — saved to localStorage | P0 |
| SET-02 | **Password Change:** Validates current password before accepting new password | P0 |
| SET-03 | **Theme Selector:** Visual grid of theme swatches with active indicator | P1 |
| SET-04 | **License Management:** Status display, Installation ID (copiable), License activation textarea, Deactivate button (with confirmation) | P0 |
| SET-05 | **Licensing Plans Display:** 3 pricing cards (1 Month ₹299, 6 Months ₹1499, 1 Year ₹2,999) with "Buy via WhatsApp" buttons | P0 |
| SET-06 | **Data Backup:** Export and Import buttons, last backup timestamp | P0 |
| SET-07 | Settings page save triggers page reload after 500ms delay | P1 |

---

## 7. Data Model & Schemas

### 7.1 RepairJob

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `id` | string | ✅ | auto-generated | Internal unique ID: `{timestamp}-{random7}` |
| `job_id` | string | ✅ | auto-generated | Display job ID: `ARS-{YYYY}-{NNNN}` |
| `client_name` | string | ✅ | — | Customer name |
| `mobile_number` | string | ✅ | — | Customer phone number |
| `address` | string | ❌ | — | Customer address |
| `device_type` | DeviceType | ✅ | `'Laptop'` | `'Laptop'` / `'Desktop'` / custom string |
| `device_brand` | string | ✅ | — | Device brand (e.g., HP, Dell) |
| `device_model` | string | ✅ | — | Device model (e.g., Pavilion 15) |
| `serial_number` | string | ❌ | — | Device serial number |
| `repair_issue` | string | ✅ | — | Description of the problem |
| `repair_notes` | string | ❌ | — | Internal technician notes |
| `status` | RepairStatus | ✅ | `'Pending'` | `'Pending'` / `'Repaired'` / `'Return'` |
| `repair_charge` | number | ✅ | `0` | Labor charge in ₹ |
| `payment_status` | PaymentStatus | ✅ | `'Unpaid'` | `'Paid'` / `'Unpaid'` |
| `advance_paid` | number | ✅ | `0` | Advance payment received in ₹ |
| `created_at` | string (ISO) | ✅ | current time | Job creation/intake timestamp |
| `updated_at` | string (ISO) | ✅ | current time | Last update timestamp |
| `job_products` | JobProduct[] | ❌ | `[]` | Parts/products attached to job |

### 7.2 Product

| Field | Type | Required | Default | Description |
|-------|------|----------|---------|-------------|
| `id` | string | ✅ | auto-generated | `prod-{timestamp}-{random7}` |
| `name` | string | ✅ | — | Product name |
| `standard_price` | number | ✅ | — | Default selling price in ₹ |
| `stock_level` | number | ✅ | — | Current quantity in stock |
| `min_stock_alert` | number | ✅ | — | Alert threshold |
| `created_at` | string (ISO) | ✅ | current time | Product creation timestamp |

### 7.3 LicensePayload (signed by issuer)

| Field | Type | Description |
|-------|------|-------------|
| `installationId` | string | Target machine's installation ID |
| `expiry` | number | Unix timestamp (milliseconds) of expiration |
| `plan` | string | Plan name (e.g., "1 Month License") |
| `signature` | string | Base64-encoded ECDSA signature |
| `clientDetails` | string? | Optional client metadata |

### 7.4 ClientAggregate (computed, not stored)

| Field | Type | Description |
|-------|------|-------------|
| `name` | string | Customer name |
| `mobile` | string | Phone number |
| `address` | string? | Last known address |
| `totalJobs` | number | Count of repair jobs |
| `totalRevenue` | number | Sum of all job totals (₹) |
| `jobs` | RepairJob[] | All associated repair jobs |

### 7.5 localStorage Key Map

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `demo_session` | `"true"/"false"` | `"false"` | Session state |
| `demo_password` | string | `"password"` | Login password |
| `demo_repair_jobs` | JSON (RepairJob[]) | `[]` | All repair jobs |
| `demo_products` | JSON (Product[]) | `[]` | All inventory products |
| `owner_name` | string | `"Mechanic"` | Owner/technician name |
| `shop_name` | string | `"Computer Repair Shop"` | Shop display name |
| `shop_contact` | string | `""` | Shop contact number |
| `shop_email` | string | `""` | Shop email address |
| `shop_address` | string | `""` | Shop physical address |
| `ars_installation_id` | string | auto-generated | Unique machine Installation ID |
| `ars_license_key` | string \| null | `null` | Active license key (Base64) |
| `ars_license_revoked` | `"true"/"false"` | `"false"` | License revocation flag |
| `ars_printed_invoices` | JSON (string[]) | `[]` | Array of printed job_ids (trial counter) |
| `ars_deactivation_code` | string \| null | `null` | Last deactivation code generated |
| `ars_theme` | ThemeName | `"premium-dark"` | Selected visual theme |
| `last_backup_time` | string (ISO) \| null | `null` | Last backup export timestamp |

---

## 8. Routing & Navigation

### Route Map

| Path | Component | Auth Required | Description |
|------|-----------|---------------|-------------|
| `/login` | `LoginPage` | ❌ | Authentication screen |
| `/` | `DashboardPage` | ✅ | Main dashboard with KPIs |
| `/repairs` | `RepairsPage` | ✅ | Repair job listing (Service Queue) |
| `/repairs/new` | `RepairFormPage` | ✅ | New repair job form |
| `/repairs/edit/:id` | `RepairFormPage` | ✅ | Edit existing repair job |
| `/inventory` | `InventoryPage` | ✅ | Parts & inventory management |
| `/clients` | `ClientsPage` | ✅ | Client directory & CRM |
| `/invoice/:id` | `InvoicePage` | ✅ | Invoice preview & print |
| `/settings` | `SettingsPage` | ✅ | App configuration |

### Navigation Structure

```
Sidebar (persistent on desktop, overlay on mobile):
├── Dashboard     /
├── Repairs       /repairs
├── Inventory     /inventory
├── Clients       /clients
├── Settings      /settings
└── Logout        → /login
```

**Lazy Loading:** All pages are lazy-loaded via `React.lazy()` with a loading spinner fallback.

---

## 9. Licensing & Monetization Model

### Pricing Plans

| Plan | Duration | Price | Description |
|------|----------|-------|-------------|
| 1 Month License | 31 days | ₹299 | Short-term evaluation |
| 6 Months License | 183 days | ₹1,499 | Mid-term commitment |
| 1 Year License | 365 days | ₹2,999 | Best value, annual commitment |
| Custom License | User-defined | — | Admin sets custom expiry date |

### Trial Restrictions

| Feature | Trial | Licensed |
|---------|-------|----------|
| Create repair jobs | ✅ Unlimited | ✅ Unlimited |
| Edit/delete jobs | ✅ | ✅ |
| Manage inventory | ✅ | ✅ |
| View clients | ✅ | ✅ |
| Print invoices | ✅ Up to 3 | ✅ Unlimited |
| Backup/restore | ✅ | ✅ |
| Theme customization | ✅ | ✅ |
| WhatsApp messaging | ✅ | ✅ |

### License Transfer Flow

1. Customer **deactivates** license on old machine → receives `ARS-DEACT-...` code.
2. Customer sends deactivation code to admin.
3. Admin **verifies** deactivation code in Issuer Console (validates old license signature).
4. Admin issues **replacement key** for new Installation ID.
5. Two transfer policies available:
   - **Keep:** Maintains original expiry date.
   - **Reset:** Calculates remaining days and starts from current date.

---

## 10. Non-Functional Requirements

### Performance

| ID | Requirement | Target |
|----|-------------|--------|
| PERF-01 | Initial page load (production build) | < 2 seconds |
| PERF-02 | Page transition (lazy load) | < 500ms |
| PERF-03 | Job search/filter response | < 100ms |
| PERF-04 | License key verification (ECDSA) | < 200ms |
| PERF-05 | Backup export (1000 jobs) | < 1 second |

### Reliability

| ID | Requirement |
|----|-------------|
| REL-01 | Graceful `localStorage` error handling (try/catch wrappers) |
| REL-02 | Corrupted JSON fallback to empty defaults |
| REL-03 | Missing job_id on edit → redirect to repairs list with toast error |
| REL-04 | License verification failure → clear stored key, revert to trial |

### Security

| ID | Requirement |
|----|-------------|
| SEC-01 | ECDSA P-256 asymmetric cryptography — client holds only public key |
| SEC-02 | Private key exists only in the admin's Issuer Console (never transmitted) |
| SEC-03 | License signature covers installationId + expiry + plan (tamper-proof) |
| SEC-04 | Password stored in localStorage (acceptable for single-user local app) |
| SEC-05 | No network requests in main application — fully offline |
| SEC-06 | WhatsApp URLs open in new tab with `noopener,noreferrer` |

### Accessibility

| ID | Requirement |
|----|-------------|
| A11Y-01 | All form inputs have associated `<label>` elements with `htmlFor` |
| A11Y-02 | Sidebar close and menu buttons have `aria-label` attributes |
| A11Y-03 | Keyboard navigation support (/, Escape hotkeys on dashboard) |
| A11Y-04 | Semantic HTML structure (header, nav, main, aside) |

### Browser Support

| Browser | Minimum Version | Notes |
|---------|----------------|-------|
| Chrome/Chromium | 90+ | Full support |
| Firefox | 90+ | Full support |
| Safari | 15+ | Full support |
| Edge | 90+ | Full support |
| **Required API:** Web Crypto API (`crypto.subtle`) | — | ECDSA P-256 operations |

---

## 11. UI/UX Design Requirements

### Layout

| ID | Requirement |
|----|-------------|
| UI-01 | Sidebar navigation (260px wide on desktop, full-overlay on mobile) |
| UI-02 | Responsive breakpoint at 640px for mobile adaptations |
| UI-03 | Content area with top bar (mobile hamburger menu) |
| UI-04 | Print styles hide non-printable elements (`no-print` class) |

### Animations & Transitions

| ID | Requirement |
|----|-------------|
| UI-05 | Page transitions: `fadeIn` animation (opacity 0→1, translateY 8px→0, 0.3s ease) |
| UI-06 | Login shake animation on failed attempt |
| UI-07 | Button hover: `translateY(-1px)`, box-shadow glow |
| UI-08 | Spinner animation for loading states |
| UI-09 | Smooth tab panel transitions |

### Design System

| Token | CSS Variable | Purpose |
|-------|-------------|---------|
| Primary | `--color-primary` | Action buttons, active states, links |
| Success | `--color-success` | Paid/Repaired badges, confirmations |
| Danger | `--color-danger` | Delete, Unpaid/Return badges, errors |
| Warning | `--color-warning` | Pending badges, trial status |
| Surface | `--color-surface` | Card backgrounds |
| Border | `--color-border` | Dividers, card borders |
| Text | `--color-text` | Primary text |
| Text Secondary | `--color-text-sec` | Secondary/muted text |

### Component Library

| Component | File | Purpose |
|-----------|------|---------|
| `Layout` | Layout.tsx | Shell with sidebar + topbar + outlet |
| `ProtectedRoute` | ProtectedRoute.tsx | Auth guard wrapper |
| `KPICard` | KPICard.tsx | Dashboard metric display card |
| `RevenueChart` | RevenueChart.tsx | Revenue visualization |
| `ActivityTimeline` | ActivityTimeline.tsx | Recent activity feed |
| `StockAlerts` | StockAlerts.tsx | Low/healthy stock indicators |
| `ProductPicker` | ProductPicker.tsx | Inventory product selector for repair forms |
| `InvoicePrintTemplate` | InvoicePrintTemplate.tsx | Print-optimized invoice layout |
| `LicenseActivation` | LicenseActivation.tsx | License status + activation UI |
| `WhatsAppTemplates` | WhatsAppTemplates.tsx | WhatsApp message template picker modal |

---

## 12. Deployment & Distribution

### Build Process

```bash
# Development server
npm run dev          # Starts Vite dev server with HMR

# Production build
npm run build        # TypeScript compile + Vite production bundle → /dist

# Preview production build
npm run preview      # Serves the /dist folder locally

# Lint
npm run lint         # ESLint analysis
```

### Deployment Options

| Method | Description |
|--------|-------------|
| **Static hosting** | Upload `/dist` to any static file host (Netlify, Vercel, S3, GitHub Pages) |
| **Local file** | Open `dist/index.html` directly in browser (limited by `file://` CORS for Web Crypto) |
| **Electron wrapper** | Package as desktop app for offline use (recommended for production) |
| **Local HTTP server** | Python `http.server`, nginx, or any static file server |

### Distribution Notes
- No server-side component required.
- No database setup required.
- No environment variables required.
- The License Issuer Console (`ARS_Computer_Repair_Service.html`) is distributed separately to the license administrator.

---

## 13. Companion Tool: ARS License Issuer Console

### Overview

A single self-contained HTML file (`ARS_Computer_Repair_Service.html`, ~21KB) that serves as the license administration tool. This file contains the **ECDSA P-256 private key** and must be kept confidential by the license administrator.

### Features

| Tab | Feature | Description |
|-----|---------|-------------|
| **🔑 Issue License** | Generate new license keys | Enter Installation ID, select duration (1/6/12 months or custom date), set plan name, generate Base64 key |
| **🔄 Transfer License** | Process license transfers | Paste `ARS-DEACT-...` code, verify old license signature, issue replacement key for new Installation ID |
| **📋 History** | Track issued licenses | Browsable/searchable table of all generated keys with stats (total keys, active keys) |

### Issuer Console Internals

| Aspect | Detail |
|--------|--------|
| **Private Key** | ECDSA P-256 JWK with `d` parameter (signing capability) |
| **Public Key** | Embedded alongside private key for verification |
| **Data Persistence** | `localStorage` key `ars_issuer_history` |
| **Transfer Policies** | "Keep" (same expiry) or "Reset" (remaining days from now) |
| **UI Framework** | None — vanilla JS + CSS with Inter font |
| **Theme** | Dark mode only (matches cyber-neon aesthetic) |

### Security Considerations

> ⚠️ **CRITICAL:** The `ARS_Computer_Repair_Service.html` file contains the ECDSA private key in plaintext JWK format. This file must NEVER be distributed to end users. It is for the license administrator only.

---

## 14. File Manifest & Project Structure

```
ARS Computer Repair Service/
├── index.html                          # Vite entry point
├── package.json                        # Dependencies & scripts
├── vite.config.ts                      # Vite configuration
├── tsconfig.json                       # TypeScript root config
├── tsconfig.app.json                   # App TypeScript config
├── tsconfig.node.json                  # Node TypeScript config
├── eslint.config.js                    # ESLint configuration
├── .gitignore                          # Git ignore rules
├── README.md                           # Default Vite+React readme
├── ARS_Computer_Repair_Service.html # ⚠️ Admin-only License Issuer Console
│
├── public/
│   ├── favicon.svg                     # Application favicon
│   └── icons.svg                       # SVG icon sprite
│
├── src/
│   ├── main.tsx                        # React DOM entry point
│   ├── App.tsx                         # Root component with routing
│   ├── index.css                       # Complete design system (~55KB, all themes)
│   │
│   ├── contexts/
│   │   ├── AuthContext.tsx             # Authentication state management
│   │   └── ThemeContext.tsx            # Theme state management
│   │
│   ├── components/
│   │   ├── Layout.tsx                  # App shell (sidebar + topbar + outlet)
│   │   ├── ProtectedRoute.tsx          # Auth guard route wrapper
│   │   ├── KPICard.tsx                 # Dashboard KPI metric card
│   │   ├── RevenueChart.tsx            # Revenue visualization chart
│   │   ├── ActivityTimeline.tsx        # Recent activity feed
│   │   ├── StockAlerts.tsx             # Low/healthy stock alerts
│   │   ├── ProductPicker.tsx           # Inventory part selector for forms
│   │   ├── InvoicePrintTemplate.tsx    # Print-optimized invoice template
│   │   ├── LicenseActivation.tsx       # License status & activation UI
│   │   └── WhatsAppTemplates.tsx       # WhatsApp message template modal
│   │
│   ├── pages/
│   │   ├── LoginPage.tsx              # Authentication screen
│   │   ├── DashboardPage.tsx          # Main dashboard with KPIs & charts
│   │   ├── RepairsPage.tsx            # Repair job list (Service Queue)
│   │   ├── RepairFormPage.tsx         # Create/edit repair job form
│   │   ├── InventoryPage.tsx          # Parts & inventory CRUD
│   │   ├── ClientsPage.tsx            # Client directory & CRM
│   │   ├── InvoicePage.tsx            # Invoice preview & print
│   │   └── SettingsPage.tsx           # App configuration
│   │
│   ├── services/
│   │   ├── storageService.ts          # localStorage abstraction layer
│   │   ├── repairService.ts           # Repair job CRUD + stock sync
│   │   ├── productService.ts          # Product/inventory CRUD
│   │   ├── licenseService.ts          # ECDSA license verification & management
│   │   ├── backupService.ts           # JSON backup export/import/validate
│   │   └── whatsappService.ts         # WhatsApp message templates & URL gen
│   │
│   ├── types/
│   │   └── index.ts                   # All TypeScript interfaces & types
│   │
│   └── assets/                        # Static assets directory
│
├── dist/                              # Production build output
└── node_modules/                      # Dependencies
```

---

## 15. Glossary

| Term | Definition |
|------|-----------|
| **ARS** | Asymmetric Repair Service — the licensing brand name |
| **Installation ID** | Unique machine identifier (`ARS-INST-XXXX-XXXX-XXXX`) auto-generated per browser/device |
| **Job ID** | Sequential repair job identifier (`ARS-YYYY-NNNN`) visible to customers |
| **ECDSA P-256** | Elliptic Curve Digital Signature Algorithm using the P-256 curve — used for license key cryptography |
| **JWK** | JSON Web Key — standardized format for representing cryptographic keys |
| **Deactivation Code** | Machine-generated code (`ARS-DEACT-...`) produced when transferring a license, used by admin to issue a replacement |
| **Trial Mode** | Default license status allowing full functionality but limiting invoice printing to 3 unique jobs |
| **Balance Due** | `Grand Total − Advance Paid` — the remaining amount owed by the customer |
| **Grand Total** | `Labor Charge + Sum(part.price × part.quantity)` — total cost of a repair job |
| **KPI** | Key Performance Indicator — dashboard metrics |
| **Service Queue** | The repairs listing page showing all active and past repair jobs |
| **Product Picker** | Autocomplete component for attaching inventory parts to repair jobs |
| **Stock Sync** | Automatic stock level adjustment when parts are added to, modified in, or removed from repair jobs |

---

*End of Production Requirements Document.*
