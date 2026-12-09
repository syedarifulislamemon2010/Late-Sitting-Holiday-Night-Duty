<div align="center">

<img src="public/janata-bank-logo-automation.svg" alt="JB Automation Portal Logo" width="84" height="84" />

# 🏛️ JB Automation Portal
### **জনতা ব্যাংক পিএলসি. (Janata Bank PLC) — Online Banking Department**
#### **Automatic Order & Bill Generator · Duty Roster · Leave · Lunch & Closing Bill · Hardware Requisition · TAZ Committee**

[![Next.js](https://img.shields.io/badge/Next.js-16.5.0-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-61DAFB?style=for-the-badge&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0.2-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.5-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-0.45.4-C5F74F?style=for-the-badge&logo=drizzle)](https://orm.drizzle.team/)
[![Vitest](https://img.shields.io/badge/Vitest-5.1.2-6E9F18?style=for-the-badge&logo=vitest)](https://vitest.dev/)

---

*An enterprise-grade office automation, financial billing, duty roster, and leave management portal engineered for the **Online Banking Department** of **Janata Bank PLC**. It automates Late Sitting, Holiday, and Night Duty orders & allowance memos, C/L & O/L leave applications with quota & Sandwich Rule checks, Lunch & Closing bills, Hardware Requisitions, TAZ Committee Forms, targeted officer notifications, live WYSIWYG document editing, `.docx` & offline PDF exports, and full RBAC audit logging.*

</div>

---

## 📌 Table of Contents

- [✨ Core Features & Modules](#-core-features--modules)
- [🏛️ System Architecture](#️-system-architecture)
- [⚙️ Tech Stack](#️-tech-stack)
- [🧠 Business Rules & Algorithmic Engines](#-business-rules--algorithmic-engines)
- [🔔 Recipient-Targeted Notification System](#-recipient-targeted-notification-system)
- [📝 Live Document Editor, PDF Preview & DOCX Export](#-live-document-editor-pdf-preview--docx-export)
- [💾 Database Schema Overview (`src/db/schema.ts`)](#-database-schema-overview-srcdbschemats)
- [🌐 Application Routes & API Endpoints](#-application-routes--api-endpoints)
- [🛡️ Security, Proxy & RBAC Auditing](#️-security-proxy--rbac-auditing)
- [🚀 Quick Start & Development](#-quick-start--development)
- [🧪 Testing & Verification](#-testing--verification)
- [📂 Production Deployment & Runbooks](#-production-deployment--runbooks)

---

## ✨ Core Features & Modules

- 📅 **Duty Roster & Office Order Generator (`/roster`)**: Assign Late Sitting (**৳300**), Holiday Duty (**৳500**), and Night Shift (**৳1,000**) duties across cells, detect scheduling conflicts with one-click overwrite or redirect, parse roster images optionally via Gemini AI, and auto-generate Office Orders.
- 💰 **Allowance Billing & ৳7,500 Splitter (`/billing`)**: Aggregates duty allowances and automatically splits memos exceeding **৳7,500** into audit-compliant sub-memos with staggered unique reference numbers, deducting the **৳15** revenue stamp where applicable.
- ✉️ **Two-Tier Leave Application System (`/leave`)**:
  - Supports **নৈমিত্তিক ছুটি (`C/L`)** (`CASUAL`, `POST_FACTO`, `STATION_LEAVE`) and **সাধারণ ছুটি (`O/L`)** (`ORDINARY`, `ORDINARY_POST_FACTO`, `ORDINARY_STATION_LEAVE`).
  - Interactive **20/20 Casual Leave Quota Guard**: Selecting `সাধারণ ছুটি (O/L)` prompts for confirmation that all 20 casual leave days have been exhausted before unlocking `O/L` subtypes and switching application subject wording (`সাধারণ ছুটি` vs `নৈমিত্তিক ছুটি`).
  - Enforces **Sandwich Rule** duration calculations (`DD-MM-YYYY খ্রিঃ`), covering officer delegation (`delegateId`), and duplicate leave conflict warnings.
- 🍱 **Lunch Bill Sheet (`/lunch-bill`)**: Calculates working days per month (adjusted by the `Holiday` table and leave days), applies the **৳400/day** rate per present officer/executive, and exports official spreadsheets/printable memos.
- 📊 **Closing Bill Preparation (`/closing-bill`)**: Prepares official half-yearly/annual Closing Bill statements at **৳2,000** per eligible officer with live editing and Word/PDF export.
- 💻 **Hardware Requisition Portal (`/hardware-requisition`)**: Supports individual and multi-officer hardware requisitions (e.g., UPS repair / new supply) with editable official Bangla templates.
- 📋 **TAZ Committee Form Generator (`/taz-committee-form`)**: Structured form management for deployment/change committee approvals including PACS ID, routines/subroutines, backend/FTP/browser access flags, schedules, impact analysis, and implementer lists.
- 📄 **Document Archive & Offline PDF Viewer (`/documents`, `/documents/preview`)**: Centralized store for generated office orders and manual PDF/image uploads (`ManualDocument`) with uploader ownership, Admin visibility toggles, bundled offline PDF.js fallback, and direct printing.
- 🔔 **Smart Recipient-Targeted Notifications (`NotificationCenter`)**: Real-time alerts tailored strictly to affected officers and covering officers while excluding the action creator from self-notifications.
- 👔 **Employee, Executive & Cell Directory (`/employees`, `/executive`, `/cells`, `/users`)**: Cell-based officer grouping, duplicate name/Bank ID guard, dual Bangla/English fields (`name`, `nameEn`, `designation`, `designationEn`), seniority hierarchy, and role management (`ADMIN`, `USER`, `EMPLOYEE`).
- 👤 **Employee Self-Service Portal (`/my-portal`)**: Dedicated read/self-service view for `EMPLOYEE`-role accounts showing personal duty logs, leave balances, and relevant records.
- 📈 **Analytics Dashboard (`/dashboard`, `/analytics`)**: KPI summaries, monthly government/weekly holiday calendar with overrides, upcoming holidays panel, and cell-level budget/duty charts (`recharts`).
- 🔍 **Command Palette (`Ctrl + K`), Bilingual UI (`BN | EN`) & Theme Toggle**: Instant spotlight search across pages/officers/memos, Bangla/English switching, zero-flash dark/light theme (`next-themes`), and PWA offline assets (`public/manifest.json`, `public/sw.js`).
- 🗑️ **Soft-Delete Trash, Audit Logs & Backup/Restore (`/trash`, `/audit`, `/backup`)**: Entity recovery from `Trash`, detailed CRUD/auth `AuditLog` inspection, and JSON/encrypted database backup & restore endpoints (including cron support via `/api/backup/cron`).

---

## 🏛️ System Architecture

```mermaid
graph TD
    Client["Next.js React 19 UI (App Router + Tailwind CSS 4)"] --> Proxy["src/proxy.ts (Auth Gate & Token-Bucket Rate Limiter)"]
    Proxy --> Routes["App Router API Handlers (src/app/api/* — 76 HTTP handlers)"]
    Routes --> RBAC["RBAC Audit & Role Guards (ADMIN / USER / EMPLOYEE)"]
    Routes --> Services["Domain Services & Helpers (Leave, Billing, Splitter, Notifications, DOCX)"]
    Services --> Drizzle["Drizzle ORM (src/db/schema.ts)"]
    Drizzle --> PG["PostgreSQL Database"]
```

---

## ⚙️ Tech Stack

| Layer | Technology | Details (`package.json`) |
| :--- | :--- | :--- |
| **Framework** | Next.js `16.5.0` | App Router, `src/proxy.ts` edge/request proxy, webpack build |
| **UI Library** | React `19.3.1` | Client/Server components, `lucide-react` icons, `recharts` `3.11.3` |
| **Language** | TypeScript `7.0.2` / `@typescript/typescript6` `6.0.2` | Strict typecheck via `npm run typecheck` |
| **Styling & Theme** | Tailwind CSS `4.3.5` + `next-themes` `0.4.6` | Custom enterprise styling, `Inter` + Bengali web fonts (`Kalpurush`, `Noto Sans Bengali`) |
| **Authentication** | `next-auth` `4.24.15` + `bcryptjs` `3.0.3` | Credentials provider, 8h JWT session, 15-min idle timeout UI guard |
| **Database & ORM** | PostgreSQL + Drizzle ORM `0.45.4` | `postgres` `4.2.0` driver, `drizzle-kit` `0.31.11`, 17 relational tables |
| **Validation & Security** | `zod` `4.6.7` + `isomorphic-dompurify` `4.10.0` | Schema validation & HTML order sanitization |
| **Exports & AI** | `docx` `9.16.2`, `exceljs` `4.4.0`, `@google/generative-ai` `0.24.1` | `.docx` / `.xlsx` generation and optional Gemini image parsing |
| **Testing** | Vitest `5.1.2` + Playwright `1.65.2` | 35 unit/contract suites (475 tests) + E2E browser specs |

---

## 🧠 Business Rules & Algorithmic Engines

1. **Standard Allowance & Billing Constants (`src/constants/billing.ts`)**:
   - **Late Sitting**: `৳300` total (`৳100` refreshment + `৳200` conveyance)
   - **Holiday Duty**: `৳500` total (`৳250` lunch + `৳250` conveyance)
   - **Night Shift**: `৳1,000` total (`৳600` dinner + `৳400` conveyance)
   - **Lunch Bill**: `৳400` per working day attended
   - **Closing Bill**: `৳2,000` per officer
   - **Revenue Stamp**: `৳15` deduction
2. **৳7,500 Budget Splitter (`src/lib/budget-splitter.ts`)**:
   - Splits duty bill batches exceeding `৳7,500` into sequential sub-memos under the limit without reference collisions.
3. **Leave Types, Quota & Sandwich Rule (`src/constants/leave.ts`, `src/lib/leave-calculator.ts`)**:
   - Categories: Casual Leave (`CASUAL`, `POST_FACTO`, `STATION_LEAVE`) and Ordinary Leave (`ORDINARY`, `ORDINARY_POST_FACTO`, `ORDINARY_STATION_LEAVE`).
   - Intervening weekly holidays (Friday/Saturday) and government holidays are evaluated under the Sandwich Rule.
   - Standard formatting renders dates in Bengali digits (`DD-MM-YYYY খ্রিঃ`).
4. **Calendar Working Days Engine**:
   - Computes monthly active working days excluding Fridays/Saturdays and `Holiday` records, respecting explicit working-day overrides (`Holiday.isWorkingDay = true`).

---

## 🔔 Recipient-Targeted Notification System

Implemented in `src/lib/notification-helper.ts` and `src/app/api/notifications/route.ts`:

- **Self-Notification Suppression**: The operator (`ADMIN` / `USER`) who generates or modifies an Office Order, Duty Bill Memo, Lunch Bill, or Leave Application is excluded from receiving notifications for their own action.
- **Exact Recipient Matching**:
  - **Office Orders & Bill Memos**: Sent only to officers whose Employee ID, Bank ID, or normalized name (Bangla or English, honorific-stripped) appears in the order's `dutiesJson` or `employeeName`.
  - **Lunch Bills**: Sent only to officers included in `recordsJson` (excluding the creator).
  - **Leave Applications**: Sent only to the nominated covering officer (`delegateId`), never to the applicant.

---

## 📝 Live Document Editor, PDF Preview & DOCX Export

- **In-Browser WYSIWYG Editing**: Preview sheets across Leave Applications, Office Orders/Bills, Lunch Bills, Closing Bills, Hardware Requisitions, and TAZ Committee Forms allow inline `contentEditable` text adjustments prior to printing or downloading.
- **Word & Excel Exports**: Programmatic `.docx` exports via `docx` and `.xlsx` exports via `exceljs`.
- **Air-Gapped Intranet PDF Viewer**: Local PDF rendering assets in `public/vendor/pdfjs/` plus `/api/manual-documents/raw` base64 streaming and direct `/uploads/[...path]` delivery with path-traversal protection.

---

## 💾 Database Schema Overview (`src/db/schema.ts`)

All 17 tables managed by Drizzle ORM:

| Table (`pgTable`) | Purpose |
| :--- | :--- |
| `Cell` | Operational cells/units inside Online Banking Department |
| `User` | Portal accounts (`ADMIN`, `USER`, `EMPLOYEE`) with bcrypt password hashes & cell duties |
| `_UserCells` | Many-to-many assignment between `User` and `Cell` |
| `Employee` | Officer registry (`name`, `nameEn`, `designation`, `designationEn`, `bankId`, `fileNo`, `mobile`, `cellId`, `userId`) |
| `Duty` | Individual duty entries (`LATE_SITTING`, `HOLIDAY`, `NIGHT_SHIFT`, allowances, `totalBill`, `orderRef`) |
| `OfficeOrder` | Issued office orders and duty bill memos (`orderRef`, `dutiesJson`, `contentJson`, `status`) |
| `Holiday` | Official holidays and working-day overrides (`date`, `name`, `isWorkingDay`) |
| `Executive` | Senior executive hierarchy (GM, DGM, AGM) |
| `LeaveApplication` | Submitted `C/L` and `O/L` leave requests, leave balances, covering officers |
| `LunchBill` | Monthly cell-wise lunch bill sheets (`month`, `cellId`, `workingDays`, `recordsJson`) |
| `Document` | Legacy/generated document metadata |
| `ManualDocument` | Uploaded reference circulars/orders (`filePath`, `uploadedBy`, `isVisibleToUsers`) |
| `Trash` | Soft-deleted records for Admin restoration |
| `AuditLog` | Actor, action, entity, IP, user-agent, and detail audit entries |
| `HardwareRequisition` & `HardwareRequisitionItem` | Departmental hardware requests and per-officer line items |
| `TazCommitteeForm` | TAZ Committee deployment/change request forms and implementer lists |

---

## 🌐 Application Routes & API Endpoints

- **UI Pages (`src/app/`)**: `/`, `/login`, `/dashboard`, `/analytics`, `/cells`, `/employees`, `/executive`, `/roster`, `/billing`, `/lunch-bill`, `/closing-bill`, `/leave`, `/hardware-requisition`, `/taz-committee-form`, `/documents`, `/documents/preview`, `/my-portal`, `/users`, `/audit`, `/backup`, `/trash`, `/help`.
- **API Endpoints (`src/app/api/`)**: 49 route files providing **76 HTTP handlers** across `/api/analytics`, `/api/audit`, `/api/auth/*`, `/api/backup*`, `/api/cells*`, `/api/documents*`, `/api/duties*`, `/api/employees*`, `/api/executives*`, `/api/hardware-requisitions*`, `/api/health`, `/api/holidays`, `/api/leaves*`, `/api/lunch-bills*`, `/api/manual-documents*`, `/api/my-portal`, `/api/notifications`, `/api/office-orders*`, `/api/ping`, `/api/profile`, `/api/search`, `/api/taz-committee-forms*`, `/api/trash`, and `/api/users*`.
  - See [docs/API.md](docs/API.md) and [docs/rbac-observed-behavior.md](docs/rbac-observed-behavior.md) for full details.

---

## 🛡️ Security, Proxy & RBAC Auditing

- **Next.js 16 Proxy (`src/proxy.ts`)**: Enforces JWT authentication across protected routes, exposes unauthenticated static branding assets (`/janata-bank-logo*`, `/fonts`, `/sw.js`, `/manifest.*`), and enforces an in-memory token-bucket rate limiter.
- **Password & Session Hardening**: Dual-compatibility bcrypt migration on login, brute-force account/IP lockout, 8-hour NextAuth JWT sessions, 15-minute client idle timeout modal with multi-tab sync, and SMS OTP password reset (`JB Automation Portal OTP`).
- **Fail-Open RBAC Audit (`src/permissions/rbac.ts`, `src/lib/rbac-audit.ts`)**: Evaluates actions against observed role permissions (`ADMIN`, `USER`, `EMPLOYEE`) and logs `[RBAC AUDIT]` diagnostics (`RBAC_MODE=audit` or `off`).
- **Sanitization & File Safety**: HTML sanitization via `isomorphic-dompurify` and strict `path.resolve`/`path.relative` boundary validation for uploaded documents.

---

## 🚀 Quick Start & Development

### 1. Prerequisites
- **Node.js** `>= 26`
- **PostgreSQL**

### 2. Installation & Configuration
```bash
git clone https://github.com/syedarifulislamemon2010/Late-Sitting-Holiday-Night-Duty.git
cd Late-Sitting-Holiday-Night-Duty
npm install
```

Copy `.env.example` to `.env` and configure the required variables:
```env
DATABASE_URL=postgresql://username:password@127.0.0.1:5432/duty_portal
NEXTAUTH_SECRET=your_nextauth_secret_key_here
NEXTAUTH_URL=http://localhost:3000
TRUST_PROXY_HEADERS=false
CRON_SECRET=your_secure_cron_secret_key_here
BACKUP_ENCRYPTION_KEY=your_backup_encryption_hex_key_here
ALLOW_SEED=false
GEMINI_API_KEY=your_gemini_api_key_here
ERROR_WEBHOOK_URL=https://chat.janatabank-bd.com/hooks/your_webhook_token
RBAC_MODE=audit
```

### 3. Database Push & Launch
```bash
# Push Drizzle schema to PostgreSQL
npm run db:push

# Optional development seed (requires ALLOW_SEED=true)
npm run db:seed

# Start development server (includes ./polyfill.js)
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

---

## 🧪 Testing & Verification

```bash
# TypeScript typecheck
npm run typecheck

# ESLint
npm run lint

# Vitest unit & contract test suite (35 files, 475 tests)
npm run test

# Contract tests only
npm run test:contract

# Integration tests
npm run test:integration

# Production build
npm run build

# Full verification pipeline (typecheck + lint + test + build)
npm run verify
```

---

## 📂 Production Deployment & Runbooks

Operational runbooks and architecture decision records live under `docs/`:
- **Deployment Runbook**: [docs/runbooks/deploy.md](docs/runbooks/deploy.md)
- **Migrations & Integrity**: [docs/runbooks/migrations.md](docs/runbooks/migrations.md), [docs/runbooks/integrity-migration-release-pack.md](docs/runbooks/integrity-migration-release-pack.md)
- **Backup & Restore Drill**: [docs/runbooks/backup-restore-drill.md](docs/runbooks/backup-restore-drill.md)
- **Security, CSP & Secret Rotation**: [docs/runbooks/csp.md](docs/runbooks/csp.md), [docs/runbooks/secret-rotation.md](docs/runbooks/secret-rotation.md), [docs/runbooks/incident.md](docs/runbooks/incident.md)
- **RBAC Rollout & Rollback**: [docs/runbooks/rbac-rollout.md](docs/runbooks/rbac-rollout.md), [docs/runbooks/rollback.md](docs/runbooks/rollback.md)

---

<div align="center">

Developed for **Janata Bank PLC — Online Banking Department** · **JB Automation Portal**

</div>
