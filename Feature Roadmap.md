# ARS Computer Repair Service — Feature Roadmap

**Based on:** [PRD v1.0.0](file:///home/akai/Desktop/ARS%20Computer%20Repair%20Service/ARS%20Computer%20Repair%20Service.md)
**Date:** 22 July 2026

---

## Current State Summary

ARS is a browser-based, offline-first repair shop management system with:
- Repair job CRUD with status/payment tracking
- Inventory management with stock sync
- Auto-aggregated client directory
- Invoice generation (print-ready)
- WhatsApp integration (templates)
- ECDSA licensing system
- 6 themes, localStorage persistence, static Cloudflare Pages deployment

---

## Phase 1 — Quick Wins (1–2 weeks each)

High-impact features that fit within the existing architecture (localStorage, no backend).

### 1.1 📊 Reports & Analytics Dashboard
- **Monthly/weekly revenue breakdown** with bar/line charts
- **Top clients by revenue** leaderboard
- **Repair turnaround time** analytics (avg time from Pending → Repaired)
- **Most common repair issues** (word cloud or frequency table)
- **Parts usage report** — most consumed inventory items
- **Export reports as PDF/CSV**

> [!TIP]
> This is the single highest-value addition. Shop owners need financial visibility beyond the 4 KPI cards.

### 1.2 🔔 Notifications & Reminders
- **Overdue job alerts** — jobs pending beyond configurable threshold (e.g., 3 days)
- **Payment follow-up reminders** — unpaid jobs past N days
- **Low stock notifications** on dashboard load (persistent banner, not just badge)
- **Browser notifications** (with user opt-in via Notification API)

### 1.3 🏷️ Job Tags & Priority Levels
- Add `priority` field: `Normal | Urgent | Critical`
- Visual priority badges on job cards (color-coded)
- Filter service queue by priority
- Sort by priority option

### 1.4 📝 Repair Notes Timeline
- Convert `repair_notes` from a single text field to a **timestamped notes array**
- Each note entry: `{ text, timestamp, type: 'diagnosis' | 'update' | 'internal' }`
- Technician can append notes as work progresses
- Visible in job detail and client history

### 1.5 🧾 Estimate / Quotation Generation
- Generate a pre-repair **cost estimate** (separate from invoice)
- Share estimate via WhatsApp before starting work
- Client can approve/reject (tracked as a status field)
- Convert approved estimate → repair job with pre-filled data

---

## Phase 2 — Core Enhancements (2–4 weeks each)

Features that meaningfully expand the product's capability.

### 2.1 📸 Photo Attachments
- Capture/upload device photos at intake (damage documentation)
- Store as Base64 in localStorage (with size limits)
- Before/after photo comparison
- Attach photos to repair notes timeline
- Include thumbnail in invoice (optional)

> [!IMPORTANT]
> localStorage has a ~5–10 MB limit. Implement a configurable max photo count per job (e.g., 3 photos × 200 KB compressed).

### 2.2 📅 Job Calendar View
- Calendar view (month/week) showing job timelines
- Color-coded by status (Pending = orange, Repaired = green, Return = blue)
- Click date to see jobs created/completed on that day
- Drag-and-drop estimated completion date (optional)

### 2.3 🖨️ Thermal Printer Receipt Support
- Generate compact receipt format (58mm/80mm thermal printer widths)
- Separate print layout from full A4 invoice
- Include QR code linking to WhatsApp for feedback
- Token/claim stub for client pickup

### 2.4 🔄 Recurring Service Plans
- Define service contracts (e.g., "Annual Maintenance — ₹5,000/year")
- Track renewal dates
- Auto-remind before expiry via dashboard alert
- Link recurring plans to client records

### 2.5 📦 Purchase Orders & Supplier Tracking
- Track **where** inventory parts come from
- Supplier directory: name, contact, WhatsApp
- Purchase order records: date, supplier, items, cost price
- **Profit margin calculation**: selling price vs. cost price per part
- Reorder alerts with supplier quick-contact via WhatsApp

---

## Phase 3 — Multi-Device & Collaboration (4–8 weeks each)

Requires architectural evolution beyond localStorage.

### 3.1 ☁️ Cloud Sync (Optional Backend)
- **IndexedDB migration** — move from localStorage to IndexedDB for larger storage
- **Optional Cloudflare Workers backend** for cloud sync
- Sync data across multiple devices/browsers
- Conflict resolution (last-write-wins or manual merge)
- Encrypted sync (E2E encryption with user-held key)

> [!WARNING]
> This is the biggest architectural shift. It should be opt-in, preserving the zero-infrastructure default.

### 3.2 👥 Multi-User & Role-Based Access
- Multiple technician accounts (each with own login)
- Roles: `Owner | Technician | Viewer`
- Job assignment to specific technicians
- Per-user activity log
- Owner can view all, technicians see only assigned jobs

### 3.3 📱 PWA (Progressive Web App)
- Add `manifest.json` and service worker
- Install as native app on Android/iOS
- Full offline support with service worker caching
- Push notifications for job status changes
- App icon on home screen

### 3.4 🔗 QR Code Job Tracking
- Generate QR code per job (encodes job URL or job ID)
- Print QR on receipt/sticker for the client
- Client scans QR → sees read-only job status page (public route)
- No login required for status check

---

## Phase 4 — Growth & Scale (8+ weeks)

Features for shops scaling to multiple locations or higher volume.

### 4.1 📍 Multi-Location Support
- Multiple shop profiles with independent settings
- Cross-location inventory transfers
- Location-based reporting
- Centralized owner dashboard across locations

### 4.2 🤖 Smart Diagnostics Assistant
- **Common fix suggestions** based on device type + issue keywords
- Historical repair data analysis: "This issue on HP Pavilion typically costs ₹X and takes Y days"
- Auto-suggest parts from inventory based on issue description
- Powered by local pattern matching (no external AI API needed for v1)

### 4.3 💬 SMS / Email Integration
- Send job status updates via SMS (Twilio/MSG91 integration)
- Email invoice as PDF attachment
- Automated status change notifications
- Configurable notification preferences per client

### 4.4 📊 Business Intelligence Dashboard
- Year-over-year comparisons
- Seasonal trend analysis
- Client retention metrics
- Revenue forecasting (simple moving average)
- Inventory turnover rate
- Technician performance metrics (if multi-user enabled)

### 4.5 🧩 Plugin / Extension System
- Allow third-party or custom extensions
- Hook system for job lifecycle events (onCreate, onStatusChange, onComplete)
- Custom field definitions per shop
- Custom WhatsApp template builder

---

## Priority Matrix

| Feature | Impact | Effort | Priority |
|---|---|---|---|
| Reports & Analytics | 🔴 High | 🟡 Medium | **P0** |
| Notifications & Reminders | 🔴 High | 🟢 Low | **P0** |
| Job Tags & Priority | 🟡 Medium | 🟢 Low | **P1** |
| Repair Notes Timeline | 🟡 Medium | 🟢 Low | **P1** |
| Estimate / Quotation | 🔴 High | 🟡 Medium | **P1** |
| Photo Attachments | 🟡 Medium | 🟡 Medium | **P2** |
| Job Calendar View | 🟡 Medium | 🟡 Medium | **P2** |
| Thermal Printer Receipts | 🟡 Medium | 🟢 Low | **P2** |
| Recurring Service Plans | 🟢 Low | 🟡 Medium | **P3** |
| Purchase Orders | 🔴 High | 🔴 High | **P2** |
| Cloud Sync | 🔴 High | 🔴 High | **P3** |
| Multi-User / RBAC | 🟡 Medium | 🔴 High | **P3** |
| PWA | 🔴 High | 🟡 Medium | **P2** |
| QR Code Job Tracking | 🟡 Medium | 🟢 Low | **P2** |
| Multi-Location | 🟢 Low | 🔴 High | **P4** |
| Smart Diagnostics | 🟡 Medium | 🔴 High | **P4** |
| SMS / Email | 🟡 Medium | 🔴 High | **P3** |
| Business Intelligence | 🟡 Medium | 🟡 Medium | **P3** |
| Plugin System | 🟢 Low | 🔴 High | **P4** |

---

## Recommended Next Steps

1. **Start with Phase 1** — all features work within current localStorage architecture
2. **Reports & Analytics** is the single most impactful addition
3. **PWA conversion** (Phase 3.3) is a quick win that dramatically improves the mobile experience
4. **Defer cloud sync** until there's a clear multi-device need from users

> [!NOTE]
> All Phase 1 and Phase 2 features maintain the zero-infrastructure promise. Phase 3+ features are opt-in expansions that don't break the offline-first default.

---

*Which features would you like to prioritize? I can create a detailed implementation plan for any of them.*

