<div align="center">
  <img src="public/favicon.svg" alt="ARS Computer Repair Service Logo" width="88" height="88" />

  <h1>ARS Computer Repair Service</h1>

  <p>
    <strong>Offline-first repair shop management system with zero backend infrastructure.</strong>
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/Vite-6-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 6" />
    <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5.7" />
  </p>
</div>

**ARS Computer Repair Service** is a browser-based workshop management app for repair intake, parts inventory, client history, print-ready invoices, WhatsApp updates, and ECDSA P-256 licensing — running locally in `localStorage` with zero server setup.

---

## Key Features

| Module | What It Does |
| :--- | :--- |
| **Sign In & Registration** | Split-panel `#/login` and `#/register` supporting **username, email, or both**, salted SHA-256 local credential hashing, password visibility toggle, Caps Lock indicator, and legacy `admin` / `password` quick start before registration. |
| **Dashboard** | Time-of-day greeting, 4 KPI cards (`Total Today`, `Pending Repairs`, `Completed Today`, `Unpaid Balance`), 7-day Revenue chart, Stock Alerts, Recent Activity feed, Quick Stats, and `/` global search hotkey. |
| **Service Queue & Repair Form** | Monotonic `ARS-YYYY-NNNN` job IDs, status/payment quick cycling, multi-field search & filters, local-date **Intake Date** (`Custom Date` / `Use Today` for back-dated or upcoming jobs), and live financial ledger. |
| **Inventory & Parts Picker** | Product CRUD with low/healthy stock badges, atomic stock deduct/restore on job create/edit/delete, plus inline **+ Add** / **+ Add Part** custom part support inside repair forms. |
| **Client Directory** | Auto-aggregated CRM grouped by customer name and normalized Indian mobile number (`91...`), sorted by lifetime revenue with expandable job history, Call (`tel:`), and WhatsApp templates. |
| **Print-Ready Invoices** | Fixed white-background `@media print` invoice template (`INVOICE`, `PAID` watermark, line items, balance due) gated by a 3-unique-invoice trial limit. |
| **WhatsApp Integration** | Pre-filled `wa.me` links for Job Intake, Repair Complete, Invoice Summary, and License Purchase requests. |
| **ECDSA P-256 Licensing** | Client-side Web Crypto verification, cryptographically generated Installation ID (`ARS-INST-...`), persistent deactivation/transfer codes (`ARS-DEACT-...`), and safe non-HTTPS LAN key preservation. |
| **6 Themes & JSON Backups** | `Elite Light`, `Premium Dark`, `Deep AMOLED`, `Cyber Neon`, `Soft Pastel`, and `Auto System`; password-redacted JSON export, strict backup validation/restore, and storage-quota alerts. |

---

## Project Stats

| Metric | Current State |
| :--- | :--- |
| **Routes / Pages** | 10 routes (`8` lazy-loaded authenticated/public pages) |
| **Services** | `7` (`authService`, `repairService`, `productService`, `whatsappService`, `licenseService`, `backupService`, `storageService`) |
| **UI Components** | `17` (layout, auth guard, dashboard widgets, invoice template, modals, UI primitives, custom SVG `BrandLogo` & `WhatsAppIcon`) |
| **Contexts** | `2` (`AuthContext`, `ThemeContext`) |
| **Build & Lint** | `tsc -b && vite build` + `eslint .` (0 errors) |

---

## Tech Stack

- **UI:** React 19, Lucide React, React Hot Toast, Custom CSS (CSS custom properties + 6 themes)
- **Language & Build:** TypeScript 5.7, Vite 6, React Router DOM 7 (`HashRouter`)
- **Browser APIs:** `localStorage`, Web Crypto API (`SHA-256` & `ECDSA P-256`), `window.print()`

---

## Getting Started

### Prerequisites

- **Node.js 18+** for development & production builds.

### Run Locally

```bash
cd ARS-Computer-Repair-Service
npm install
npm run dev
```

Open `http://localhost:5173`.

### Scripts & Verification

```bash
# Development server (http://localhost:5173)
npm run dev

# Type-check & production build (outputs to dist/)
npm run build

# Preview production build
npm run preview

# Lint codebase
npm run lint
```

---

## Project Layout

```text
ARS-Computer-Repair-Service/
├── public/favicon.svg          # Brand SVG favicon
└── src/
    ├── App.tsx                 # HashRouter routes & storage-error listener
    ├── index.css               # Design tokens, 6 themes, layout & auth CSS
    ├── contexts/               # AuthContext, ThemeContext
    ├── services/               # storage, auth, repair, product, whatsapp, license, backup
    ├── components/             # Layout, ProtectedRoute, dashboard, ProductPicker, Invoice, UI
    ├── pages/                  # Login, Dashboard, Repairs, RepairForm, Inventory, Clients, Invoice, Settings
    ├── styles/                 # ui.css, invoice.css
    └── types/index.ts          # Domain TypeScript interfaces
```

---

## License & Documentation

- License: [LICENSE](LICENSE) (`© 2026 All Right Reserved Abdurrahman`)
- Full technical specification: [ARS Computer Repair Service.md](ARS%20Computer%20Repair%20Service.md)
- Design tokens & component guidelines: [DESIGN.md](DESIGN.md)

---

<div align="center">
  <sub>Build by Abdurrahman</sub>
</div>
