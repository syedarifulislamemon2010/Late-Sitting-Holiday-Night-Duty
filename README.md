<div align="center">

<img src="public/janata-bank-logo-automation.svg" alt="JB Automation Portal Logo" width="80" height="80" />

# 🏛️ JB Automation Portal

**জনতা ব্যাংক পিএলসি. (Janata Bank PLC) — অনলাইন ব্যাংকিং ডিপার্টমেন্ট (Online Banking Department)**  
অফিস ডিউটি রোস্টার, ভাতা বিলিং, ছুটি ব্যবস্থাপনা, অফিসিয়াল ফরম ও অফলাইন ডকুমেন্ট অটোমেশন পোর্টাল

[![Version](https://img.shields.io/badge/Version-0.2.0-0b5e9e?style=flat-square)](CHANGELOG.md)
[![Next.js](https://img.shields.io/badge/Next.js-16.5.3-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-087ea4?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.1.2-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-0.45.4-22c55e?style=flat-square)](https://orm.drizzle.team/)
[![Node.js](https://img.shields.io/badge/Node.js-26.15.1-339933?style=flat-square&logo=node.js)](.nvmrc)
[![Vitest](https://img.shields.io/badge/Tests-538_Passing-16a34a?style=flat-square&logo=vitest)](https://vitest.dev/)

</div>

---

## 📌 সূচিপত্র

1. [সিস্টেম ওভারভিউ ও মডিউলসমূহ](#১-সিস্টেম-ওভারভিউ-ও-মডিউলসমূহ)
2. [বিজনেস লজিক ও নিয়মাবলি (Single Source of Truth)](#২-বিজনেস-লজিক-ও-নিয়মাবলি)
3. [আর্কিটেকচার ও কোর ইঞ্জিনিয়ারিং ডায়াগ্রাম](#৩-আর্কিটেকচার-ও-কোর-ইঞ্জিনিয়ারিং-ডায়াগ্রাম)
4. [টেক স্ট্যাক, ডাটাবেস (১৯ টেবিল) ও রাউট ইনভেন্টরি](#৪-টেক-স্ট্যাক-ডাটাবেস-১৯-টেবিল-ও-রাউট-ইনভেন্টরি)
5. [রোল-ভিত্তিক ইউজার ম্যানুয়াল](#৫-রোল-ভিত্তিক-ইউজার-ম্যানুয়াল)
6. [লোকাল সেটআপ ও Red Hat Linux (RHEL 8/9) ডিপ্লয়মেন্ট](#৬-লোকাল-সেটআপ-ও-red-hat-linux-rhel-89-ডিপ্লয়মেন্ট)
7. [প্রোডাকশন অপারেশনস: মাইগ্রেশন, ব্যাকআপ, রোলব্যাক ও সিকিউরিটি](#৭-প্রোডাকশন-অপারেশনস-মাইগ্রেশন-ব্যাকআপ-রোলব্যাক-ও-সিকিউরিটি)
8. [টেস্টিং ও ভেরিফিকেশন](#৮-টেস্টিং-ও-ভেরিফিকেশন)

---

## ১. সিস্টেম ওভারভিউ ও মডিউলসমূহ

ব্যাংক ইন্ট্রানেটে (RHEL 8/9) পরিচালিত এই পোর্টালটি ম্যানুয়াল রেজিস্টার, আলাদা Word/Excel বিল শিট এবং ছুটির হিসাবকে একীভূত করে।

| বিভাগ | রুট | মূল কার্যকারিতা |
| :--- | :--- | :--- |
| **ডিউটি রোস্টার ও অফিস আদেশ** | `/roster` | Late Sitting, Holiday, Night Shift এন্ট্রি; ডুপ্লিকেট/ছুটি কনফ্লিক্ট গার্ড; ব্যাংক ক্লোজিং দিবস সুরক্ষা; বাংলা/ইংরেজি ক্যালেন্ডার পিকার ও ঐচ্ছিক Gemini AI ইমেজ পার্সিং |
| **বিলিং ও কনসোলিডেটেড রিপোর্ট** | `/billing`, `/analytics` | `৳7,500` অটো-স্প্লিটার, জ্যেষ্ঠতা ক্রম ([`seniority.ts`](src/lib/seniority.ts)), লিগ্যাল পেজ প্রিন্ট ও কর্মকর্তা-ভিত্তিক সমন্বিত রিপোর্ট (CSV সহ) |
| **ছুটি ব্যবস্থাপনা ও আমার পোর্টাল** | `/leave`, `/my-portal` | `C/L` ও `O/L` (২০/২০ কোটা প্রম্পট গার্ড), স্যান্ডউইচ রুল, মাসিক ছুটির ক্যালেন্ডার, কাভারিং অফিসার নোটিফিকেশন ও ব্যক্তিগত ডিউটি হিস্ট্রি |
| **মাসিক ও বিশেষ বিল শিট** | `/lunch-bill`, `/closing-bill`, `/training-bill` | সেলের কর্মদিবস/ছুটি বাদ দিয়ে লাঞ্চ বিল, অর্ধ-বার্ষিক/বার্ষিক ক্লোজিং বিল এবং অনলাইন/অফলাইন ট্রেইনিং যাতায়াত বিল (`.docx`/Print) |
| **ফরম ও রিকুইজিশন** | `/hardware-requisition`, `/taz-committee-form` | একক/যৌথ হার্ডওয়্যার চাহিদাপত্র ও সফটওয়্যার রিলিজ TAZ কমিটি ফরম (লাইভ `contentEditable` এডিটর ও `.docx` এক্সপোর্ট) |
| **ডিরেক্টরি ও ডকুমেন্ট আর্কাইভ** | `/cells`, `/employees`, `/executive`, `/documents`, `/documents/preview` | দ্বিভাষিক প্রোফাইল (`nameEn`, `designationEn`, `designationShort`, `fileNoBn`), সেল সিলেকশন অর্ডারে প্রিন্ট ও ১০০% অফলাইন [`pdfjs-dist`](public/vendor/pdfjs/) প্রিভিউ |
| **অ্যাডমিন ও সিস্টেম সুরক্ষা** | `/users`, `/audit`, `/trash`, `/backup`, `/help` | ৩ স্তরের রোল, `AuditLog` ট্রেইল, সফট-ডিলিট রিসাইকেল বিন, AES-256-GCM এনক্রিপ্টেড ব্যাকআপ + [`multi-tab-channel.ts`](src/lib/multi-tab-channel.ts) সেইম-পেজ লক |

**অতিরিক্ত কোর সক্ষমতা:** `Ctrl + K` Spotlight Search, `BN | EN` রিয়েল-টাইম ভাষা পরিবর্তন, ডার্ক/লাইট থিম ([`DESIGN_TOKENS.md`](DESIGN_TOKENS.md)), স্বয়ংক্রিয় বাংলা সাল ফুটার ও PWA ইনস্টলেশন ([`src/app/manifest.ts`](src/app/manifest.ts))।

---

## ২. বিজনেস লজিক ও নিয়মাবলি

| নিয়ম / ইঞ্জিন | উৎস ফাইল | কার্যকর হিসাব ও আচরণ |
| :--- | :--- | :--- |
| **ডিউটি ও বিল রেট** | [`src/constants/billing.ts`](src/constants/billing.ts) | **Late Sitting:** `৳300` (`৳100` আপ্যায়ন + `৳200` যাতায়াত) · **Holiday:** `৳500` (`৳250` + `৳250`) · **Night Shift:** `৳1,000` (`৳600` + `৳400`) · **Lunch:** `৳400/দিন` · **Closing:** `৳2,000` · **Stamp:** `৳15` |
| **ব্যাংক ক্লোজিং দিবস গার্ড** | [`src/lib/closing-day.ts`](src/lib/closing-day.ts) | `৩০ জুন` ও `৩০ ডিসেম্বর` অফিসিয়াল কর্মদিবস হলে **কেবল ওই তারিখেই** `LATE_SITTING` ব্লক (পূর্ববর্তী দিন `২৯ জুন`/`২৯ ডিসেম্বর` অনুমোদিত); আর ৩০ তারিখ শুক্র/শনি/সরকারি ছুটি হলে কেবল তখনই ঠিক আগের শেষ কর্মদিবস ক্লোজিং দিবস হিসেবে গণ্য হয়ে `LATE_SITTING` ব্লক করে |
| **৳7,500 বাজেট স্প্লিটার** | [`src/lib/budget-splitter.ts`](src/lib/budget-splitter.ts) | বিল মেমো `৳7,500` ছাড়ালে অডিট কমপ্লায়েন্সের জন্য স্বয়ংক্রিয়ভাবে একাধিক সাব-মেমোতে ভাগ করে ইউনিক রেফারেন্স তৈরি করে |
| **সিনিয়রিটি ও বাংলা ইউনিকোড** | [`src/lib/seniority.ts`](src/lib/seniority.ts), [`billingCalculations.ts`](src/app/billing/utils/billingCalculations.ts) | পদবি র‍্যাংক, `bankId`, `fileNo` এবং ইউনিকোড-নরমালাইজড নাম (`\u09DF`/`\u09AF\u09BC` সমন্বয়) অনুযায়ী রোস্টার, বিল ও রিপোর্ট সাজানো হয় |
| **ছুটি ও স্যান্ডউইচ রুল** | [`src/lib/leave-calculator.ts`](src/lib/leave-calculator.ts) | ছুটির শুরু ও শেষের মাঝের সাপ্তাহিক/সরকারি ছুটি মোট ছুটিতে যোগ হয়; `O/L` নেওয়ার আগে ২০/২০ নৈমিত্তিক ছুটি (`C/L`) শেষ হওয়া নিশ্চিত করতে হয় |
| **টার্গেটেড নোটিফিকেশন** | [`src/lib/notification-helper.ts`](src/lib/notification-helper.ts) | অ্যাক্টর নিজের কাজের Self-Notification পান না; অর্ডার/বিলের কেবল সংশ্লিষ্ট কর্মকর্তা ও ছুটির ক্ষেত্রে কেবল কাভারিং অফিসার (`delegateId`) নোটিফিকেশন পান |

---

## ৩. আর্কিটেকচার ও কোর ইঞ্জিনিয়ারিং ডায়াগ্রাম

নিচে সিস্টেমের ৫টি মূল ইঞ্জিনিয়ারিং ভিউ দেওয়া হলো। পূর্ণাঙ্গ ৪২-ডায়াগ্রাম ভিজ্যুয়াল অ্যাটলাস (সব ১৪টি UML, DFD L0/L1/L2, ৪-লেভেল C4, BPMN, Swimlane, SIPOC, Wireframe, Decision Table/Tree, FTA ও WBS সহ) রয়েছে **[`docs/architecture-diagrams.md`](docs/architecture-diagrams.md)** ফাইলে। *(পাবলিক ক্লাউড AWS/Azure/GCP ও Agile Sprint Burndown অন-প্রিমিস ব্যাংক প্রজেক্টে প্রযোজ্য না হওয়ায় বাদ রাখা হয়েছে।)*

### ৩.১ সিস্টেম ও RHEL ডিপ্লয়মেন্ট আর্কিটেকচার
```mermaid
flowchart LR
    Browser["Intranet Browser / PWA (React 19 + Next.js 16)"] -->|"HTTP/HTTPS LAN"| FW["RHEL 8/9 firewalld + SELinux"]
    FW --> Nginx["Nginx Reverse Proxy (:80/:443)"]
    Nginx -->|"proxy_pass 127.0.0.1:3000"| Proxy["src/proxy.ts (NextAuth JWT + Rate Limiter + CSP)"]
    Proxy --> API["App Router APIs (50 Route Files / 82 Handlers) + Zod + rbac-audit"]
    API --> Domain["7 Services + Pure Engines (ClosingDay, Splitter, Leave, Seniority, DOCX)"]
    Domain --> Repos["6 Repositories + Drizzle ORM 0.45.4"]
    Repos -->|"127.0.0.1:5432"| PG[("PostgreSQL 15+ (19 Tables)")]
    API --> FS[("Local Disk: uploads/, backups/, public/vendor/pdfjs/")]
    Cron["Linux cron (/api/backup/cron & pg_dump)"] -->|"AES-256-GCM / Custom Format"| PG
```

### ৩.২ রোস্টার ডিউটি এন্ট্রি ও নোটিফিকেশন সিকোয়েন্স
```mermaid
sequenceDiagram
    actor Op as Cell Operator
    participant UI as Roster UI & Multi-Tab Guard
    participant API as check-conflicts & POST /api/duties
    participant Svc as DutyService.createDuties
    participant DB as PostgreSQL (Tx)

    Op->>UI: Select Duty Type & Dates
    UI->>API: Check Closing Day, Holiday, Leave & Duplicates
    API->>Svc: checkIsHoliday / checkIsClosingDay
    Svc-->>UI: Validation Result or Conflict Alert
    Op->>UI: Submit Assignment
    UI->>API: POST /api/duties (JWT + Zod Validated)
    API->>Svc: Cell-Scope Check + DB Transaction
    Svc->>DB: Enforce Holiday/Closing/Leave Rules -> INSERT Duty + AuditLog
    DB-->>UI: HTTP 201 Created -> Notify Affected Recipients
```

### ৩.৩ ব্যাংক ক্লোজিং দিবস ও ডিউটি অনুমোদন ফ্লোচার্ট
```mermaid
flowchart TD
    Start(["তারিখ ও ডিউটি টাইপ নির্বাচন"]) --> Hol{"শুক্র/শনি বা সরকারি ছুটি?"}
    Hol -->|"হ্যাঁ"| HolCheck{"ডিউটি টাইপ = LATE_SITTING?"}
    HolCheck -->|"হ্যাঁ"| Reject1["ব্লক: ছুটির দিনে লেট সিটিং নয়"]
    HolCheck -->|"না (HOLIDAY / NIGHT_SHIFT)"| Allow1["অনুমোদিত"]
    Hol -->|"না (কর্মদিবস)"| Is30{"৩০ জুন বা ৩০ ডিসেম্বর?"}
    Is30 -->|"হ্যাঁ"| Reject2["ব্লক: নির্ধারিত ৩০ তারিখে ক্লোজিং দিবস (আগের দিন অনুমোদিত)"]
    Is30 -->|"না"| Shifted{"৩০ তারিখ ছুটির দিন এবং এটি ঠিক আগের শেষ কর্মদিবস?"}
    Shifted -->|"হ্যাঁ"| Reject3["ব্লক: কার্যকর ক্লোজিং দিবস"]
    Shifted -->|"না"| TypeCheck{"ডিউটি টাইপ = HOLIDAY?"}
    TypeCheck -->|"হ্যাঁ"| Reject4["ব্লক: কর্মদিবসে হলিডে নয়"]
    TypeCheck -->|"না"| Allow2["অনুমোদিত (নাইট/লেট দ্বন্দ্ব ও ছুটি চেক সাপেক্ষে)"]
```

### ৩.৪ কোর ডোমেইন ERD (১৯ টেবিলের মূল সম্পর্ক)
```mermaid
erDiagram
    CELL ||--o{ EMPLOYEE : "has members"
    CELL }o--o{ USER : "_UserCells"
    USER ||--o| EMPLOYEE : "linked profile"
    EMPLOYEE ||--o{ DUTY : "performs"
    OFFICE_ORDER ||--o{ DUTY : "orderRef"
    HOLIDAY ||--o{ DUTY : "governs calendar"
    USER ||--o{ LEAVE_APPLICATION : "submits"
    CELL ||--o{ LUNCH_BILL : "monthly sheet"
    USER ||--o{ HARDWARE_REQUISITION : "requests"
    HARDWARE_REQUISITION ||--o{ HARDWARE_REQUISITION_ITEM : "items"
    USER ||--o{ TAZ_COMMITTEE_FORM : "submits"
    USER ||--o{ TRAINING_BILL : "claims"
    USER ||--o{ LOGIN_ATTEMPT : "brute-force lockout"
    USER ||--o{ AUDIT_LOG : "audit trail"
```

### ৩.৫ অফিস অর্ডার লাইফসাইকেল ও ডিউরেবল লগইন লকআউট স্টেট মেশিন
```mermaid
stateDiagram-v2
    [*] --> Draft : Duties Assigned
    Draft --> Generated : Office Order / Split Bill Created
    Generated --> Printed : Printed / Previewed
    Printed --> Approved : Finance Memo Issued
    Draft --> Deleted : Soft Delete
    Generated --> Deleted : Soft Delete to Trash
    Approved --> Deleted : Admin Soft Delete to Trash
    Deleted --> Generated : Restored via /api/trash

    state "LoginAttempt Lockout" as LockState {
        [*] --> Clean
        Clean --> Counting : Failed Attempt 1..4
        Counting --> Locked15m : Count >= 5 (15m DB Lock)
        Locked15m --> Clean : Expired or Reset
    }
```

---

## ৪. টেক স্ট্যাক, ডাটাবেস (১৯ টেবিল) ও রাউট ইনভেন্টরি

### টেক স্ট্যাক (`package.json` v`0.2.0`)
| স্তর | প্যাকেজ ও ভার্সন | ভূমিকা |
| :--- | :--- | :--- |
| **কোর ও UI** | Next.js `16.5.3` (`--webpack`), React `19.3.1`, Tailwind CSS `4.3.5`, `lucide-react` `1.96.0`, `recharts` `3.11.3`, `next-themes` `0.4.6` | App Router, `src/proxy.ts`, ডার্ক/লাইট থিম ও বাংলা ফন্ট |
| **টাইপ ও ল্যাঙ্গুয়েজ** | TypeScript `7.1.2` (`@typescript/typescript6` `6.0.2`), Node.js `>=26` (`.nvmrc`: `26.15.1`) | Strict type checking ও `./polyfill.js` |
| **অথ ও ডাটাবেস** | `next-auth` `4.24.15`, `bcryptjs` `3.0.3`, `drizzle-orm` `0.45.4`, `postgres` `4.4.0`, `drizzle-kit` `0.31.11` | JWT (8h), ১৫মি আইডল টাইমআউট, ১৯টি `pgTable` |
| **নিরাপত্তা ও ডকুমেন্ট** | `zod` `4.6.7`, `isomorphic-dompurify` `4.11.0`, `docx` `9.22.0`, `exceljs` `4.4.0`, `pdfjs-dist` `6.5.438`, `@google/genai` `3.12.0` | ১৮টি Zod স্কিমা, HTML স্যানিটাইজেশন, `.docx`/`.xlsx`, অফলাইন PDF ও ঐচ্ছিক OCR |
| **টেস্টিং ও লিন্টিং** | Vitest `5.1.2`, Playwright `1.66.1`, ESLint `10.17.0`, `eslint-config-next` `16.5.3`, Vite `8.4.6`, `tsx` `4.23.18` | ইউনিট, সিকিউরিটি, DB ইন্টিগ্রেশন ও E2E যাচাই |

### ডাটাবেস স্কিমা ([`src/db/schema.ts`](src/db/schema.ts) — ১৯টি টেবিল)
`Cell`, `User`, `_UserCells`, `Employee`, `Duty` (`numeric(12,2)` ভাতা কলাম), `Document`, `OfficeOrder`, `Holiday`, `Executive`, `Trash`, `LeaveApplication`, `LunchBill`, `ManualDocument`, `AuditLog`, `HardwareRequisition`, `HardwareRequisitionItem`, `TazCommitteeForm`, `LoginAttempt`, `TrainingBill`।

### পেজ ও API ইনভেন্টরি
- **UI পেজ (২৩টি রুট):** `/`, `/login`, `/dashboard`, `/analytics`, `/cells`, `/employees`, `/executive`, `/roster`, `/billing`, `/lunch-bill`, `/closing-bill`, `/leave`, `/hardware-requisition`, `/taz-committee-form`, `/training-bill`, `/documents`, `/documents/preview`, `/my-portal`, `/users`, `/audit`, `/backup`, `/trash`, `/help`।
- **API এন্ডপয়েন্ট (৫০টি ফাইল / ৮২টি HTTP হ্যান্ডলার):** [`docs/API.md`](docs/API.md) ও `src/app/api/`-তে বিন্যস্ত (`/api/auth/[...nextauth]`, `/api/employees*`, `/api/cells*`, `/api/executives*`, `/api/users*`, `/api/duties*`, `/api/office-orders*`, `/api/holidays`, `/api/leaves*`, `/api/lunch-bills*`, `/api/documents*`, `/api/manual-documents*`, `/api/hardware-requisitions*`, `/api/taz-committee-forms*`, `/api/training-bills*`, `/api/analytics`, `/api/my-portal`, `/api/notifications`, `/api/profile`, `/api/search`, `/api/audit`, `/api/backup*`, `/api/trash`, `/api/health`, `/api/ping`)।

---

## ৫. রোল-ভিত্তিক ইউজার ম্যানুয়াল

* **`ADMIN` (সিস্টেম অ্যাডমিন):** ব্যাংক আইডি (`026799` ইত্যাদি) দিয়ে লগইন -> `/cells` ও `/users` থেকে সেল/অ্যাকাউন্ট/পাসওয়ার্ড রিসেট -> `/employees` ও `/executive`-এ ডিরেক্টরি পরিচালনা -> `/documents` ভিজিবিলিটি (`isVisibleToUsers`), `/trash` রিস্টোর, `/audit` লগ ও `/backup` পরিচালনা।
* **`USER` (সেল অপারেটর / ইনচার্জ):** `/roster`-এ কর্মদিবস/ক্লোজিং-ডে গার্ড মেনে ডিউটি ও অফিস আদেশ তৈরি -> `/billing`-এ `৳7,500` স্প্লিটসহ মেমো ও রিপোর্ট প্রিন্ট -> `/lunch-bill`, `/closing-bill`, `/training-bill`, `/hardware-requisition`, `/taz-committee-form` তৈরি ও লাইভ এডিট/`docx` ডাউনলোড -> `/employees` সেল-ভিত্তিক প্রিন্ট।
* **`EMPLOYEE` (সেলফ-সার্ভিস):** `/my-portal`-এ ব্যক্তিগত ডিউটি ক্যালেন্ডার, ভাতা হিসাব ও ছুটির ব্যালেন্স দেখা -> `/leave`-এ `C/L` বা `O/L` (২০/২০ কোটা নিশ্চিতকরণসহ), তারিখ ও কাভারিং অফিসার সিলেক্ট করে আবেদন সংরক্ষণ ও প্রিন্ট/`.docx` এক্সপোর্ট।

---

## ৬. লোকাল সেটআপ ও Red Hat Linux (RHEL 8/9) ডিপ্লয়মেন্ট

### ক. লোকাল ডেভেলপমেন্ট (Node `>=26`, PostgreSQL `15+`)
```bash
git clone https://github.com/syedarifulislamemon2010/Late-Sitting-Holiday-Night-Duty.git
cd Late-Sitting-Holiday-Night-Duty
npm install
cp .env.example .env   # মানগুলো নিজের মতো সেট করুন (আসল secret কখনো repo-তে রাখবেন না)
npm run db:push
npm run dev            # http://localhost:3000
```

**গুরুত্বপূর্ণ `.env` ভেরিয়েবল ([`.env.example`](.env.example)):**

| ভেরিয়েবল | উদ্দেশ্য ও প্রোডাকশন মান |
| :--- | :--- |
| `DATABASE_URL` | PostgreSQL কানেকশন স্ট্রিং |
| `NEXTAUTH_SECRET` | JWT সাইনিং কী (`openssl rand -base64 32`) — প্রোডাকশনে বাধ্যতামূলক |
| `NEXTAUTH_URL` | ক্যানোনিকাল URL (`http://localhost:3000` বা ইন্ট্রানেট ডোমেইন) |
| `TRUST_PROXY_HEADERS` | কেবল Nginx-এর পেছনে `127.0.0.1:3000` বাইন্ড থাকলে `true`, নইলে `false` |
| `CRON_SECRET` / `BACKUP_ENCRYPTION_KEY` | `/api/backup/cron` টোকেন ও AES-256-GCM ব্যাকআপ কী (`openssl rand -hex 32`) |
| `ALLOW_SEED` | প্রোডাকশনে অবশ্যই `false` |
| `RBAC_MODE` | `audit` (ডিফল্ট লগিং) অথবা `off` |
| `GEMINI_API_KEY` / `ERROR_WEBHOOK_URL` | ঐচ্ছিক: রোস্টার OCR পার্সিং ও ক্রিটিক্যাল এরর ওয়েবহুক |

### খ. Red Hat Linux (RHEL 8/9) প্রোডাকশন সেটআপ
```bash
# ১. সিস্টেম প্যাকেজ, Node 26 ও PM2:
sudo dnf update -y && sudo dnf install -y git curl postgresql-server nginx openssl
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash && source ~/.bashrc
nvm install 26 && npm install -g pm2

# ২. PostgreSQL ও ডাটাবেস:
sudo postgresql-setup --initdb && sudo systemctl enable --now postgresql
sudo -u postgres psql -c "CREATE USER jb_user WITH PASSWORD '<strong_password>';"
sudo -u postgres psql -c "CREATE DATABASE lhn_db OWNER jb_user;"

# ৩. ক্লোন, .env, বিল্ড ও PM2 (ecosystem.config.cjs -> fork, instances: 1, port 3000):
git clone https://github.com/syedarifulislamemon2010/Late-Sitting-Holiday-Night-Duty.git
cd Late-Sitting-Holiday-Night-Duty && npm install && cp .env.example .env && chmod 600 .env
mkdir -p logs && npm run db:push && npm run build
pm2 start ecosystem.config.cjs && pm2 save && pm2 startup systemd

# ৪. Nginx + RHEL SELinux & Firewall:
sudo setsebool -P httpd_can_network_connect 1
sudo firewall-cmd --permanent --add-service=http --add-service=https && sudo firewall-cmd --reload
sudo nginx -t && sudo systemctl enable --now nginx
```

### গ. নিয়মিত সার্ভার আপডেট কমান্ড (RHEL Production)
```bash
# সাধারণ আপডেট:
git pull origin main && npm run build && pm2 reload office-work

# লকফাইল কনফ্লিক্ট বা নতুন ডিপেনডেন্সি থাকলে:
git checkout package-lock.json && git pull origin main && npm install && npm run build && pm2 reload office-work

# ভেরিফিকেশন:
curl -I http://127.0.0.1:3000/api/health && pm2 status office-work
```

---

## ৭. প্রোডাকশন অপারেশনস: মাইগ্রেশন, ব্যাকআপ, রোলব্যাক ও সিকিউরিটি

বিস্তারিত চেকলিস্ট ও সিনারিও-ভিত্তিক গাইডের জন্য [`docs/runbooks/`](docs/runbooks/) (৯টি রানবুক) দেখুন; জরুরি অপারেশনাল কমান্ডগুলো নিচে দেওয়া হলো:

* **মাইগ্রেশন ও ডুপ্লিকেট অডিট ([`docs/runbooks/migrations.md`](docs/runbooks/migrations.md)):**
  - [`src/db/migrations/`](src/db/migrations/)-এ `0000`–`0010` পর্যন্ত ১১টি মাইগ্রেশন রয়েছে। প্রোডাকশনে কনকারেন্ট ইনডেক্স বা `numeric(12,2)`/`LoginAttempt` প্রয়োগের আগে `pg_dump` ব্যাকআপ ও ডুপ্লিকেট চেক করুন:
  ```bash
  psql "$DATABASE_URL" -f scripts/check-duplicates.sql
  psql "$DATABASE_URL" -f docs/migrations-proposed/0001_duties_unique_index.sql
  psql "$DATABASE_URL" -f docs/migrations-proposed/0002_employees_bankid_unique.sql
  psql "$DATABASE_URL" -f docs/migrations-proposed/0003_duties_money_numeric_12_2.sql
  psql "$DATABASE_URL" -f docs/migrations-proposed/0004_durable_login_lockout.sql
  ```
* **ব্যাকআপ ও রিস্টোর ([`docs/runbooks/backup-restore-drill.md`](docs/runbooks/backup-restore-drill.md)):**
  ```bash
  pg_dump "$DATABASE_URL" -Fc -f "/var/backups/postgres/lhn_$(date +%Y%m%d_%H%M%S).dump"
  pg_restore -v --clean --no-acl --no-owner -d "$TARGET_DATABASE_URL" /var/backups/postgres/<file>.dump
  ```
* **জরুরি রোলব্যাক ও ট্রাবলশুটিং ([`docs/runbooks/rollback.md`](docs/runbooks/rollback.md), [`docs/runbooks/incident.md`](docs/runbooks/incident.md)):**
  ```bash
  git log --oneline -n 5
  git checkout <PREVIOUS_STABLE_COMMIT> && npm install && npm run build && pm2 reload office-work
  pm2 logs office-work --lines 100 --err && sudo systemctl status postgresql nginx
  ```
* **নিরাপত্তা, সিক্রেট রোটেশন ও RBAC ([`docs/runbooks/secret-rotation.md`](docs/runbooks/secret-rotation.md), [`docs/runbooks/csp.md`](docs/runbooks/csp.md)):**
  - `src/proxy.ts` টোকেন-বাকেট রেট লিমিটার (`300` ক্যাপাসিটি), JWT গেট ও CSP/HSTS প্রয়োগ করে; ফাইল আপলোডে পাথ বাউন্ডারি এবং HTML আউটপুটে `escapeHtml`/`isomorphic-dompurify` সক্রিয়।
  - `.env`-এ সিক্রেট বদলালে অবশ্যই `pm2 reload office-work --update-env` চালাতে হবে।
  - RBAC অডিট লগ দেখতে: `pm2 logs office-work --lines 200 | grep "\[RBAC AUDIT\] would-deny"`।

---

## ৮. টেস্টিং ও ভেরিফিকেশন

```bash
npm run verify            # typecheck + lint + সব Vitest টেস্ট + Next build
npm run typecheck         # tsc --noEmit
npm run lint              # ESLint
npm run test              # ৪৫টি Vitest স্যুইটে ৫৩৮টি ইউনিট, নিরাপত্তা ও রিগ্রেশন টেস্ট
npm run test:integration  # vitest.integration.config.ts (আসল PostgreSQL-এ ১টি ইন্টিগ্রেশন স্যুইট)
npm run build             # প্রোডাকশন বিল্ড (৫৮টি স্ট্যাটিক/ডাইনামিক রুট)
```

> `tests/e2e/` ডিরেক্টরিতে Playwright-এর ৫টি স্পেক ফাইলে (`billing-pdf`, `duty-assignment`, `employee-management`, `leave-application`, `login-dashboard`) ১১টি E2E `test()` কেস রয়েছে, যা CI (`.github/workflows/ci.yml`)-তে PostgreSQL ও লাইভ সার্ভারের বিপরীতে চলে।

---

<div align="center">

**Janata Bank PLC — Online Banking Department** · [`CHANGELOG.md`](CHANGELOG.md) · [`SECURITY.md`](SECURITY.md)

</div>
