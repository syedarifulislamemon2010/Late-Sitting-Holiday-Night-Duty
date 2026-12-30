<div align="center">

<img src="public/janata-bank-logo-automation.svg" alt="JB Automation Portal Logo" width="88" height="88" />

# 🏛️ JB Automation Portal
### **জনতা ব্যাংক পিএলসি. (Janata Bank PLC) — Online Banking Department**
#### **Complete Technical Architecture, Visual Engineering Atlas (UML/DFD/C4/ERD), RHEL Server Guide, Operations Runbook & User Manual**

[![Next.js](https://img.shields.io/badge/Next.js-16.5.3-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-61DAFB?style=for-the-badge&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.1.2-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.5-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-0.45.4-C5F74F?style=for-the-badge&logo=drizzle)](https://orm.drizzle.team/)
[![Vitest](https://img.shields.io/badge/Vitest-5.1.2-6E9F18?style=for-the-badge&logo=vitest)](https://vitest.dev/)

---

**JB Automation Portal** হলো জনতা ব্যাংক পিএলসি.-এর **অনলাইন ব্যাংকিং ডিপার্টমেন্ট (Online Banking Department)**-এর জন্য নির্মিত একটি পূর্ণাঙ্গ এন্টারপ্রাইজ অফিস অটোমেশন, ডিউটি রোস্টার, ভাতা বিলিং, ছুটি ব্যবস্থাপনা ও ডকুমেন্ট জেনারেশন পোর্টাল।

এটির মাধ্যমে **Late Sitting, Holiday Duty, Night Duty** অফিস অর্ডার ও বিল মেমো (`৳7,500` অটো-স্প্লিটার ও ব্যাংক ক্লোজিং দিবস গার্ড সহ), **দুই স্তরের ছুটির আবেদন (`C/L` ও `O/L`)**, **Lunch Bill**, **Closing Bill**, **Training Bill**, **TAZ Committee Form**, **Hardware Requisition**, **অফলাইন PDF প্রিভিউ ও লাইভ `.docx` এক্সপোর্ট**, এবং **টার্গেটেড নোটিফিকেশন** সম্পূর্ণ স্বয়ংক্রিয়ভাবে পরিচালিত হয়।

</div>

---

## 📌 সূচিপত্র (Table of Contents)

1. [✨ সিস্টেমের মূল ফিচারসমূহ (Core Features)](#-১-সিস্টেমের-মূল-ফিচারসমূহ-core-features)
2. [🧠 বিজনেস লজিক ও ক্যালকুলেশন ইঞ্জিন](#-২-বিজনেস-লজিক-ও-ক্যালকুলেশন-ইঞ্জিন)
3. [🔔 স্মার্ট টার্গেটেড নোটিফিকেশন সিস্টেম](#-৩-স্মার্ট-টার্গেটেড-নোটিফিকেশন-সিস্টেম)
4. [📖 সম্পূর্ণ ইউজার ও অপারেটর ম্যানুয়াল](#-৪-সম্পূর্ণ-ইউজার-ও-অপারেটর-ম্যানুয়াল)
5. [🏛️ সিস্টেম আর্কিটেকচার ও টেক স্ট্যাক](#️-৫-সিস্টেম-আর্কিটেকচার-ও-টেক-স্ট্যাক)
6. [💾 ডাটাবেস স্কিমা (`src/db/schema.ts`)](#-৬-ডাটাবেস-স্কিমা-srcdbschemats)
7. [🌐 পেজ রাউট এবং API এন্ডপয়েন্টসমূহ](#-৭-পেজ-রাউট-এবং-api-এন্ডপয়েন্টসমূহ)
8. [💻 লোকাল ডেভেলপমেন্ট সেটআপ (Windows / Linux / macOS)](#-৮-লোকাল-ডেভেলপমেন্ট-সেটআপ-windows--linux--macos)
9. [🐧 Red Hat Linux (RHEL 8/9) সার্ভারে সম্পূর্ণ সেটআপ ও ডিপ্লয়মেন্ট গাইড](#-৯-red-hat-linux-rhel-89-সার্ভারে-সম্পূর্ণ-সেটআপ-ও-ডিপ্লয়মেন্ট-গাইড)
10. [🔄 প্রোডাকশন ডাটাবেস মাইগ্রেশন ও ডুপ্লিকেট রেজোলিউশন পলিসি](#-১০-প্রোডাকশন-ডাটাবেস-মাইগ্রেশন-ও-ডুপ্লিকেট-রেজোলিউশন-পলিসি)
11. [💾 ব্যাকআপ, ডিজাস্টার রিকভারি (DR) ও রিস্টোর ড্রিল (`pg_dump`)](#-১১-ব্যাকআপ-ডিজাস্টার-রিকভারি-dr-ও-রিস্টোর-ড্রিল-pg_dump)
12. [⏪ জরুরি রোলব্যাক পদ্ধতি (Emergency Rollback)](#-১২-জরুরি-রোলব্যাক-পদ্ধতি-emergency-rollback)
13. [🚨 প্রোডাকশন ট্রাবলশুটিং ও ইনসিডেন্ট রেসপন্স](#-১৩-প্রোডাকশন-ট্রাবলশুটিং-ও-ইনসিডেন্ট-রেসপন্স)
14. [🛡️ সিকিউরিটি, CSP, সিক্রেট রোটেশন ও RBAC অডিটিং](#️-১৪-সিকিউরিটি-csp-সিক্রেট-রোটেশন-ও-rbac-অডিটিং)
15. [🧪 টেস্টিং ও ভেরিফিকেশন পাইপলাইন](#-১৫-টেস্টিং-ও-ভেরিফিকেশন-পাইপলাইন)
16. [📐 পূর্ণাঙ্গ সিস্টেম ডিজাইন, আর্কিটেকচার ও ডায়াগ্রাম Atlas (UML, ERD, DFD, BPMN, C4, UI/UX, Logic ও PM)](#-১৬-পূর্ণাঙ্গ-সিস্টেম-ডিজাইন-আর্কিটেকচার-ও-ডায়াগ্রাম-atlas)

---

## ✨ ১. সিস্টেমের মূল ফিচারসমূহ (Core Features)

- **অটোমেটিক অর্ডার ও বিল জেনারেটর (`/roster`, `/billing`)**:
  - Late Sitting, Holiday Duty ও Night Duty-এর রোস্টার এন্ট্রি, ডুপ্লিকেট/কনফ্লিক্ট ডিটেকশন (১-ক্লিক ওভাররাইট বা কনফ্লিক্ট রো-তে জাম্প) এবং অফিস অর্ডার/বিল মেমো তৈরি।
  - সরকারি ও সাপ্তাহিক ছুটির ক্যালেন্ডারের সাথে সমন্বয় করে প্রকৃত কর্মদিবস হিসাব এবং **ব্যাংক ক্লোজিং দিবস (`৩০ জুন` ও `৩০ ডিসেম্বর`, আর ওই দিন ছুটি হলে পূর্ববর্তী শেষ কর্মদিবস)**-এ `LATE_SITTING` স্বয়ংক্রিয়ভাবে প্রতিরোধ।
  - **কর্মকর্তাদের জ্যেষ্ঠতা (Seniority) সুরক্ষা**: [src/lib/seniority.ts](src/lib/seniority.ts)-এর মাধ্যমে পদবি র‍্যাংক, `bankId`, `fileNo` এবং বাংলা ইউনিকোড-নরমালাইজড নাম (`\u09DF`/`\u09AF\u09BC` সমন্বয়) অনুযায়ী রোস্টার, বিল প্রিন্ট এবং কনসোলিডেটেড রিপোর্টে সঠিক ক্রম বজায় থাকে।
  - ঐচ্ছিকভাবে Gemini AI (`GEMINI_API_KEY`) ব্যবহার করে রোস্টার/কর্মকর্তার ইমেজ থেকে ডেটা পার্সিং।
- **দুই ধরণের ছুটির আবেদন ও মাসিক ক্যালেন্ডার (`/leave`)**:
  - **নৈমিত্তিক ছুটি (`C/L`)**: নৈমিত্তিক ছুটি (`CASUAL`), ঘটনাত্তোর ছুটি (`POST_FACTO`) এবং কর্মস্থল ত্যাগের অনুমতিসহ নৈমিত্তিক ছুটি (`STATION_LEAVE`)।
  - **সাধারণ ছুটি (`O/L`)**: সাধারণ ছুটি (`ORDINARY`), ঘটনাত্তোর সাধারণ ছুটি (`ORDINARY_POST_FACTO`) এবং কর্মস্থল ত্যাগের অনুমতিসহ সাধারণ ছুটি (`ORDINARY_STATION_LEAVE`)।
  - **কোটা প্রম্পট গার্ড ও বছরভিত্তিক ক্যালেন্ডার**: `সাধারণ ছুটি (O/L)` সিলেক্ট করলে ২০/২০ নৈমিত্তিক ছুটির কোটা শেষ হয়েছে কি না তা ওয়ার্নিং ডায়ালগের মাধ্যমে নিশ্চিত করা হয়; এবং ২০২৬/২০২৭+ বছর পরিবর্তনের সাথে সাথে ছুটির কোটা ও ক্যালেন্ডার স্বয়ংক্রিয়ভাবে রিসেট ও সিঙ্ক হয়।
- **লাঞ্চ বিল, ক্লোজিং বিল ও ট্রেইনিং বিল (`/lunch-bill`, `/closing-bill`, `/training-bill`)**:
  - সেলের সক্রিয় কর্মদিবস ও কর্মকর্তাদের উপস্থিতি/ছুটির দিন অনুযায়ী স্বয়ংক্রিয় লাঞ্চ বিল (`৳400/দিন`) এবং অর্ধ-বার্ষিক/বার্ষিক ক্লোজিং বিল (`৳2,000`) প্রস্তুত।
  - **ট্রেইনিং যাতায়াত বিল (`/training-bill`)**: অনলাইন/অফলাইন, ডিপার্টমেন্টাল/নন-ডিপার্টমেন্টাল ট্রেইনিং, বাংলা `fileNoBn` ও স্বয়ংক্রিয় বাংলা টাকা/তারিখ রূপান্তরসহ লাইভ প্রিভিউ ও `.docx` এক্সপোর্ট।
- **হার্ডওয়্যার রিকুইজিশন ও TAZ কমিটি ফরম (`/hardware-requisition`, `/taz-committee-form`)**:
  - একক বা একাধিক কর্মকর্তার জন্য হার্ডওয়্যার (যেমন UPS মেরামত / নতুন সরবরাহ) রিকুইজিশন এবং সফটওয়্যার রিলিজ/পরিবর্তনের জন্য পূর্ণাঙ্গ TAZ কমিটি ফরম জেনারেশন।
- **লাইভ ইন-ব্রাউজার এডিটিং (`contentEditable`) ও `.docx` / অফলাইন PDF এক্সপোর্ট**:
  - প্রতিটি জেনারেটেড লেটার/মেমো/ফরম সরাসরি ব্রাউজার প্রিভিউতে ক্লিক করে এডিট করা যায় এবং প্রিন্ট, PDF বা Microsoft Word (`.docx`) হিসেবে ডাউনলোড করা যায়।
  - **১০০% অফলাইন PDF ভিউয়ার (`/documents`, `/documents/preview`)**: ইন্টারনেট বা বাইরের CDN ছাড়াই লোকাল `public/vendor/pdfjs/` (`pdfjs-dist 6.5.438`, `pdf.min.mjs` / `pdf.worker.min.mjs`) ও ব্রাউজার নেটিভ ভিউয়ারের মাধ্যমে PDF/ইমেজ প্রিভিউ।
- **কর্মকর্তা, নির্বাহী ও সেল ডিরেক্টরি (`/employees`, `/executive`, `/cells`, `/users`)**:
  - সিনিয়রিটি ও সেল অনুযায়ী কর্মকর্তাদের তালিকা, বাংলা ও ইংরেজি নাম/পদবি/সংক্ষিপ্ত পদবি/বাংলা নথি নম্বর (`nameEn`, `designationEn`, `designationShort`, `fileNoBn`), একই নাম বা ব্যাংক আইডি থাকলে ডুপ্লিকেট প্রতিরোধ গার্ড এবং ৩ স্তরের রোল (`ADMIN`, `USER`, `EMPLOYEE`)।
  - অ্যাডমিন ও ইনচার্জ/অতিরিক্ত দায়িত্বপ্রাপ্তদের জন্য একক বা একাধিক সেল সিলেকশনের ক্রম অনুযায়ী প্রিন্ট প্রিভিউ/PDF (`ইনচার্জ` ব্যাজসহ, `অতিরিক্ত দায়িত্ব` ও শেয়ার্ড ইনচার্জ ডুপ্লিকেট এন্ট্রি বাদ দিয়ে)।
- **অন্যান্য প্রিমিয়াম সুবিধা**:
  - **মাল্টি-ট্যাব সেইম-পেজ লক ও ইনপুট ওভাররাইট সুরক্ষা ([src/lib/multi-tab-channel.ts](src/lib/multi-tab-channel.ts))**: একই ব্রাউজারে একাধিক ট্যাবে একই পেজ খোলা হলে সতর্কবার্তা ও সিঙ্ক সুরক্ষা দেয় যাতে ডেটা ওভাররাইট না হয়।
  - **Spotlight Search (`Ctrl + K` / `Cmd + K`)**: যেকোনো কর্মকর্তা, ব্যাংক আইডি, সেল বা পেজে তাৎক্ষণিক নেভিগেশন।
  - **বাংলা ⇄ ইংরেজি (`BN | EN`) টগল ও 0ms ডার্ক/লাইট থিম**: সম্পূর্ণ ইন্টারফেস রিয়েল-টাইমে ভাষা ও থিম পরিবর্তন।
  - **রিসাইকেল বিন (`/trash`), অডিট লগ (`/audit`) ও ব্যাকআপ/রিস্টোর (`/backup`)**: সফট-ডিলিট রিকভারি, বিস্তারিত অডিট ট্রেইল এবং AES-256-GCM এনক্রিপ্টেড ব্যাকআপ + `/api/backup/cron` সাপোর্ট (raw JSON ডাম্প ব্লক করা)।
  - **PWA সাপোর্ট**: `src/app/manifest.ts` (`/manifest.webmanifest`), `public/manifest.json` এবং `public/sw.js` দিয়ে ডেস্কটপ/মোবাইলে অ্যাপ হিসেবে ইনস্টলযোগ্য।

---

## 🧠 ২. বিজনেস লজিক ও ক্যালকুলেশন ইঞ্জিন

| নিয়ম / ইঞ্জিন | উৎস ফাইল | কার্যকর হিসাব ও আচরণ |
| :--- | :--- | :--- |
| **Late Sitting ভাতা** | `src/constants/billing.ts` | মোট **৳300** (`refreshment`: `৳100` + `conveyance`: `৳200`) |
| **Holiday Duty ভাতা** | `src/constants/billing.ts` | মোট **৳500** (`lunch`: `৳250` + `conveyance`: `৳250`) |
| **Night Shift ভাতা** | `src/constants/billing.ts` | মোট **৳1,000** (`dinner`: `৳600` + `conveyance`: `৳400`) |
| **Lunch, Closing & Training বিল** | `src/constants/billing.ts`, `src/lib/training-bill.ts` | লাঞ্চ বিল **৳400/দিন**, ক্লোজিং বিল **৳2,000**, রেভিনিউ স্ট্যাম্প **৳15**, ট্রেইনিং যাতায়াত ডিফল্ট **৳400/দিন** |
| **ব্যাংক ক্লোজিং দিবস লজিক** | `src/lib/closing-day.ts` | `৩০ জুন` ও `৩০ ডিসেম্বর` অফিসিয়াল কর্মদিবস হলে সেই তারিখে `LATE_SITTING` ব্লক থাকে (তবে পূর্ববর্তী দিন অনুমোদিত); ওই দিন ছুটির দিন হলেই কেবল ঠিক পূর্ববর্তী কর্মদিবসে শিফট হয় |
| **৳7,500 বাজেট স্প্লিটার** | `src/lib/budget-splitter.ts` | কোনো বিল মেমো `৳7,500` অতিক্রম করলে অডিট কমপ্লায়েন্সের জন্য স্বয়ংক্রিয়ভাবে একাধিক সাব-মেমোতে ভাগ করে ইউনিক রেফারেন্স নম্বর তৈরি করে |
| **স্যান্ডউইচ রুল ও তারিখ** | `src/lib/leave-calculator.ts` | ছুটির শুরু ও শেষের মাঝে সাপ্তাহিক বা সরকারি ছুটি পড়লে নীতিমালা অনুযায়ী তা মোট ছুটি হিসেবে গণনা করে এবং `DD-MM-YYYY খ্রিঃ` ফরম্যাটে আউটপুট দেয় |
| **কর্মদিবস ও হলিডে ওভাররাইড** | `src/lib/leave-calculator.ts`, `src/repositories/holiday.repository.ts` | শুক্রবার ও শনিবার বাদ দিয়ে কর্মদিবস গণে; তবে `Holiday` টেবিলে `isWorkingDay = true` থাকলে সেটি কর্মদিবস হিসেবে যোগ হয় |

---

## 🔔 ৩. স্মার্ট টার্গেটেড নোটিফিকেশন সিস্টেম

`src/lib/notification-helper.ts` এবং `src/app/api/notifications/route.ts`-এ প্রোডাকশন নোটিফিকেশন লজিক কঠোরভাবে নিয়ন্ত্রিত:

1. **Self-Notification প্রতিরোধ**: যিনি নিজের আইডি দিয়ে অফিস অর্ডার, বিল মেমো, লাঞ্চ বিল বা ছুটির আবেদন তৈরি বা সম্পাদনা করবেন (`AuditLog` থেকে প্রাপ্ত অ্যাক্টর বা `generatedBy` ম্যাচ), তিনি নিজের কাজের নোটিফিকেশন **পাবেন না**।
2. **শুধুমাত্র সংশ্লিষ্ট প্রাপক (Recipient Matching)**:
   - **অফিস অর্ডার ও বিল মেমো**: অর্ডারের `dutiesJson` বা `employeeName`-এ যাদের `employeeId`, `bankId`, অথবা সম্মানসূচক পদবি (`জনাব`/`ডাঃ` ইত্যাদি) বাদ দিয়ে বাংলা/ইংরেজি নাম রয়েছে, **শুধুমাত্র তারাই** নোটিফিকেশন পাবেন। অন্য কেউ (অন্য আইডি থেকে করা হলেও নিজের নাম থাকলে) কেবল তখনই নোটিফিকেশন পাবেন যখন তিনি ওই অর্ডার বা বিলের অন্তর্ভুক্ত।
   - **লাঞ্চ বিল শিট**: শিটের `recordsJson`-এ থাকা সংশ্লিষ্ট কর্মকর্তারাই নোটিফিকেশন পাবেন (তৈরিকারী ব্যতীত)।
   - **ছুটির আবেদন**: আবেদনকারীর পরিবর্তে শুধুমাত্র মনোনীত কাভারিং অফিসার (`delegateId`) নোটিফিকেশন পাবেন।

---

## 📖 ৪. সম্পূর্ণ ইউজার ও অপারেটর ম্যানুয়াল

### ক. অ্যাডমিনিস্ট্রেটর (`ADMIN`) গাইড
1. **লগইন ও প্রোফাইল**: ব্যাংক আইডি (যেমন `026799`) ও পাসওয়ার্ড দিয়ে লগইন করুন। পাসওয়ার্ড ভুলে গেলে সিস্টেম অ্যাডমিন **`/users`** পেজ থেকে নতুন পাসওয়ার্ড সেট করে দেবেন।
2. **সেল ও ইউজার তৈরি**:
   - **সেলসমূহ (`/cells`)**: নতুন সেল তৈরি বা সম্পাদনা করুন। যেকোনো সেলের "কর্মকর্তার তালিকা" ক্লিক করলে সরাসরি সেই সেলের ফিল্টারসহ `/employees` পেজে নিয়ে যায়।
   - **ইউজার ম্যানেজমেন্ট (`/users`)**: অপারেটরদের জন্য `USER`, কর্মকর্তাদের জন্য `EMPLOYEE`, বা প্রশাসনিক কাজের জন্য `ADMIN` রোল ও নির্ধারিত সেল বরাদ্দ করুন।
3. **কর্মকর্তা ও নির্বাহী তালিকা (`/employees`, `/executive`)**: কর্মকর্তার বাংলা ও ইংরেজি নাম/পদবি, বাংলা নথি নম্বর, ব্যাংক আইডি, ফাইল নম্বর ও মোবাইল সংরক্ষণ করুন। ডুপ্লিকেট নাম বা ব্যাংক আইডি দিলে সিস্টেম তা স্বয়ংক্রিয়ভাবে ব্লক করবে।
4. **ডকুমেন্ট ভিজিবিলিটি ও রিসাইকেল বিন (`/documents`, `/trash`)**: ম্যানুয়াল আপলোড করা নথিপত্র সাধারণ ইউজারদের জন্য উন্মুক্ত (`isVisibleToUsers`) করতে পারেন এবং ভুলবশত ডিলিট হওয়া ডিউটি/কর্মকর্তা/অর্ডার `/trash` থেকে রিস্টোর করতে পারেন।
5. **ব্যাকআপ ও অডিট লগ (`/backup`, `/audit`)**: সিস্টেমের সমস্ত CRUD ও লগইন অ্যাক্টিভিটি পর্যবেক্ষণ করুন এবং যেকোনো সময় পূর্ণ এনক্রিপ্টেড ডেটাবেস ব্যাকআপ ডাউনলোড বা রিস্টোর করুন।

### খ. সেল অপারেটর (`USER`) গাইড
1. **ডিউটি রোস্টার ও অফিস আদেশ (`/roster`)**:
   - সেল ও ডিউটির ধরণ (`Late Sitting`, `Holiday`, `Night Duty`) নির্বাচন করে কর্মচারী-ভিত্তিক বা তারিখ-ভিত্তিক মোডে তারিখ ও কর্মকর্তাদের সিলেক্ট করুন।
   - পূর্বে এন্ট্রি থাকলে **Conflict Resolution Dialog** আসবে — সেখান থেকে আগের এন্ট্রি ওভাররাইট করতে বা সরাসরি তালিকা দেখতে পারবেন।
   - একাধিক সারি সিলেক্ট করে একবারে বাল্ক ডিলিট করা যায়।
2. **বিলিং ও মেমো তৈরি (`/billing`)**: মাস ও ক্যাটাগরি অনুযায়ী মেমো জেনারেট করুন। `৳7,500`-এর বেশি হলে সিস্টেম স্বয়ংক্রিয়ভাবে ভাগ করে দেবে। প্রিভিউতে যেকোনো লাইনে ক্লিক করে সরাসরি এডিট করে প্রিন্ট বা `.docx` ডাউনলোড করুন।
3. **লাঞ্চ ও ক্লোজিং বিল (`/lunch-bill`, `/closing-bill`)**: মাস সিলেক্ট করলে সিস্টেম ওই মাসের কর্মদিবস ও কর্মকর্তাদের ছুটির দিন বাদ দিয়ে হিসাব দেখাবে; প্রিভিউ এডিট করে `.docx`/প্রিন্ট নেওয়া যাবে।
4. **হার্ডওয়্যার রিকুইজিশন, TAZ ফরম ও ট্রেইনিং বিল (`/hardware-requisition`, `/taz-committee-form`, `/training-bill`)**: প্রয়োজনীয় আইটেম ও কর্মকর্তার তথ্য দিয়ে ফরম সেভ ও এক্সপোর্ট করুন।

### গ. কর্মকর্তা / সেলফ-সার্ভিস (`EMPLOYEE`) গাইড
1. **আমার পোর্টাল (`/my-portal`)**: ব্যক্তিগত ডিউটি হিস্ট্রি (অফিস অর্ডার ও বিল থেকে সিঙ্ককৃত ক্যালেন্ডার), সম্মানী বিবরণী এবং ছুটির ব্যালেন্স দেখুন।
2. **ছুটির আবেদন (`/leave`)**:
   - **ধাপ ১**: `ছুটির ধরণ` থেকে **নৈমিত্তিক ছুটি (C/L)** অথবা **সাধারণ ছুটি (O/L)** বেছে নিন। (`O/L` বেছে নিলে ২০/২০ নৈমিত্তিক ছুটি শেষ কি না তা প্রম্পটে নিশ্চিত করতে হবে)।
   - **ধাপ ২**: সাব-টাইপ (`Casual`/`Ordinary`, `Post-facto`, `Station Leave`), শুরু ও শেষের তারিখ এবং দায়িত্ব পালনকারী কাভারিং অফিসার সিলেক্ট করুন।
   - **ধাপ ৩**: মাসিক ছুটির ক্যালেন্ডার ও আবেদনপত্র প্রিভিউতে যাচাই (প্রয়োজনে সরাসরি এডিট) করে প্রিন্ট বা `.docx` ডাউনলোড করুন এবং সংরক্ষণ করুন।

---

## 🏛️ ৫. সিস্টেম আর্কিটেকচার ও টেক স্ট্যাক

| স্তর | প্রযুক্তি ও ভার্সন (`package.json`) | বিবরণ |
| :--- | :--- | :--- |
| **ফ্রেমওয়ার্ক** | Next.js `16.5.3` | App Router, Webpack প্রোডাকশন বিল্ড (`--webpack`), `src/proxy.ts` |
| **ফ্রন্টএন্ড ও UI** | React `19.3.1`, Tailwind CSS `4.3.5`, `lucide-react` `1.96.0`, `recharts` `3.11.3` | রেসপনসিভ UI, `Inter` + বাংলা ফন্ট (`Kalpurush`, `Noto Sans Bengali`), `next-themes` `0.4.6` |
| **টাইপ সেফটি** | TypeScript `7.1.2` (`@typescript/typescript6` `6.0.2`) | `tsc --noEmit` দ্বারা কম্পাইল-টাইম টাইপ ভ্যালিডেশন |
| **অথেনটিকেশন** | `next-auth` `4.24.15`, `bcryptjs` `3.0.3` | ক্রেডেনশিয়াল লগইন, ৮ ঘণ্টা JWT সেশন, ১৫ মিনিট আইডল টাইমআউট, ডাটাবেস-ভিত্তিক ব্রুট-ফোর্স লকআউট (`LoginAttempt`) |
| **ডাটাবেস ও ORM** | PostgreSQL, Drizzle ORM `0.45.4`, `postgres` `4.4.0`, `drizzle-kit` `0.31.11` | **১৯টি** রিলেশনাল টেবিল, `numeric(12,2)` মানি কলাম ও কম্পোজিট ইনডেক্স |
| **ডকুমেন্ট ও অ্যানালিটিক্স** | `docx` `9.22.0`, `exceljs` `4.4.0`, `pdfjs-dist` `6.5.438`, `@google/genai` `3.12.0` | Word/Excel এক্সপোর্ট, অফলাইন ES মডিউল PDF রেন্ডারিং এবং ঐচ্ছিক AI ইমেজ পার্সিং (`gemini-2.5-flash`) |
| **নিরাপত্তা** | `zod` `4.6.7`, `isomorphic-dompurify` `4.11.0` | ১৮টি Zod ভ্যালিডেশন স্কিমা, HTML স্যানিটাইজেশন ও `src/lib/html-escape.ts` |
| **টেস্টিং ও টুলিং** | Vitest `5.1.2`, Playwright `1.66.1`, ESLint `10.17.0`, Vite `8.4.6`, `tsx` `4.23.18` | ইউনিট/নিরাপত্তা টেস্ট, ইন্টিগ্রেশন টেস্ট, `eslint-config-next` `16.5.3` + `tests/e2e/` স্পেক |
| **রানটাইম** | Node.js `>= 26` (`.nvmrc`: `26.15.1`) | `./polyfill.js` ও `@next/swc-wasm-nodejs` `16.5.3` সহ সার্ভার এক্সিকিউশন |

---

## 💾 ৬. ডাটাবেস স্কিমা (`src/db/schema.ts`)

| # | টেবিল (`pgTable`) | মূল কাজ |
| :---: | :--- | :--- |
| ১ | `Cell` | ডিপার্টমেন্টের সেল/ইউনিটসমূহ |
| ২ | `User` | সিস্টেম অ্যাকাউন্ট (`ADMIN`, `USER`, `EMPLOYEE`), বিক্রিপ্ট পাসওয়ার্ড হ্যাশ, `nameEn` ও `cellDuties` |
| ৩ | `_UserCells` | `User` ও `Cell`-এর Many-to-Many সম্পর্ক |
| ৪ | `Employee` | কর্মকর্তাদের ডিরেক্টরি (`name`, `nameEn`, `designation`, `designationEn`, `designationShort`, `bankId`, `fileNo`, `fileNoBn`, `mobile`, `cellId`, `userId`) |
| ৫ | `Duty` | ডিউটি রেকর্ড (`LATE_SITTING`, `HOLIDAY`, `NIGHT_SHIFT`, `numeric(12,2)` `allowance1`, `allowance2`, `totalBill`, `orderRef`) |
| ৬ | `Document` | সিস্টেম জেনারেটেড ডকুমেন্ট ফাইল রেফারেন্স ও সাইজ |
| ৭ | `OfficeOrder` | ইস্যুকৃত অফিস অর্ডার ও বিল মেমো (`orderRef`, `dutiesJson`, `contentJson`, `status`) |
| ৮ | `Holiday` | সরকারি ছুটি এবং ওয়ার্কিং-ডে ওভাররাইড (`date`, `name`, `isWorkingDay`) |
| ৯ | `Executive` | শীর্ষ নির্বাহী কর্মকর্তাদের প্যানেল (GM, DGM, AGM) |
| ১০ | `Trash` | রিসাইকেল বিনে থাকা সফট-ডিলিটেড রেকর্ড |
| ১১ | `LeaveApplication` | `C/L` ও `O/L` ছুটির আবেদন, ব্যালেন্স ট্র্যাকিং ও কাভারিং অফিসার |
| ১২ | `LunchBill` | মাসভিত্তিক সেলের লাঞ্চ বিল শিট (`month`, `cellId`, `workingDays`, `recordsJson`) |
| ১৩ | `ManualDocument` | ম্যানুয়ালি আপলোডকৃত পিডিএফ/ডকুমেন্ট ও পাবলিক ভিজিবিলিটি (`isVisibleToUsers`) |
| ১৪ | `AuditLog` | সিস্টেমের সমস্ত লগইন ও CRUD অ্যাক্টিভিটির IP ও ব্রাউজারসহ অডিট রেকর্ড |
| ১৫ | `HardwareRequisition` | হার্ডওয়্যার চাহিদাপত্র হেডার (`requesterUserId`, `cellName`, `hardwareType`, `upsAction`, `mode`) |
| ১৬ | `HardwareRequisitionItem` | হার্ডওয়্যার চাহিদাপত্রের আইটেমভিত্তিক তালিকা (`serialNo`, `officerUserId`, `hardwareLabel`) |
| ১৭ | `TazCommitteeForm` | TAZ কমিটির ডেপ্লয়মেন্ট/পরিবর্তন অনুমোদন ফরম |
| ১৮ | `LoginAttempt` | প্রোডাকশন-ডিউরেবল ব্রুট-ফোর্স লকআউট ট্র্যাকিং (`key`, `username`, `ipAddress`, `count`, `lockedUntil`) |
| ১৯ | `TrainingBill` | ট্রেইনিং যাতায়াত বিল ফরম (`trainingMode`, `trainingScope`, `workingDays`, `dailyRate`, `totalAmount`, `signatureDate`) |

---

## 🌐 ৭. পেজ রাউট এবং API এন্ডপয়েন্টসমূহ

- **UI পেজ (`src/app/`, মোট ২৩টি পেজ রুট)**: `/`, `/login`, `/dashboard`, `/analytics`, `/cells`, `/employees`, `/executive`, `/roster`, `/billing`, `/lunch-bill`, `/closing-bill`, `/leave`, `/hardware-requisition`, `/taz-committee-form`, `/training-bill`, `/documents`, `/documents/preview`, `/my-portal`, `/users`, `/audit`, `/backup`, `/trash`, `/help`।
- **API রুট গ্রুপ (`src/app/api/`, মোট ৫০টি রুট ফাইল ও ৮২টি HTTP হ্যান্ডলার)**:
  - `/api/auth/[...nextauth]` (`GET`, `POST` — NextAuth লগইন ও সেশন ম্যানেজমেন্ট)
  - `/api/employees`, `/api/employees/[id]`, `/api/employees/parse-image`
  - `/api/cells`, `/api/cells/[id]`, `/api/executives`, `/api/executives/[id]`, `/api/users`, `/api/users/[id]`
  - `/api/duties`, `/api/duties/[id]`, `/api/duties/check-conflicts`, `/api/duties/parse-roster-image`
  - `/api/office-orders`, `/api/office-orders/[id]`, `/api/office-orders/next-ref`, `/api/office-orders/raw`, `/api/holidays`
  - `/api/leaves`, `/api/leaves/[id]`, `/api/leaves/balance`, `/api/leaves/log-resolve-failed`
  - `/api/lunch-bills`, `/api/lunch-bills/leave-days`
  - `/api/documents`, `/api/documents/generate-bill-memo`, `/api/documents/generate-closing-bill`, `/api/documents/generate-employee-list`, `/api/documents/generate-lunch-bill`, `/api/documents/generate-office-order`
  - `/api/manual-documents`, `/api/manual-documents/raw`
  - `/api/hardware-requisitions`, `/api/hardware-requisitions/[id]`
  - `/api/taz-committee-forms`, `/api/taz-committee-forms/[id]`
  - `/api/training-bills`, `/api/training-bills/[id]`
  - `/api/analytics`, `/api/my-portal`, `/api/notifications`, `/api/profile`, `/api/search`
  - `/api/audit`, `/api/backup`, `/api/backup/cron`, `/api/trash`, `/api/health`, `/api/ping`

---

## 💻 ৮. লোকাল ডেভেলপমেন্ট সেটআপ (Windows / Linux / macOS)

### ১. পূর্বশর্ত (Prerequisites)
- **Node.js** `>= 26`
- **PostgreSQL** `15+`

### ২. ইনস্টলেশন ও এনভায়রনমেন্ট সেটআপ
```bash
git clone https://github.com/syedarifulislamemon2010/Late-Sitting-Holiday-Night-Duty.git
cd Late-Sitting-Holiday-Night-Duty
npm install
cp .env.example .env
```

`.env` ফাইলে প্রয়োজনীয় মান বসিয়ে নিন (উদাহরণে কেবল placeholder দেওয়া হয়েছে — আসল secret বা পাসওয়ার্ড রাখবেন না):
```env
DATABASE_URL=postgresql://username:password@127.0.0.1:5432/duty_portal
NEXTAUTH_SECRET=your_nextauth_secret_key_here        # openssl rand -base64 32
NEXTAUTH_URL=http://localhost:3000
TRUST_PROXY_HEADERS=false                           # সরাসরি এক্সপোজ করলে false, Nginx-এর পেছনে true
CRON_SECRET=your_secure_cron_secret_key_here        # /api/backup/cron সুরক্ষার জন্য
BACKUP_ENCRYPTION_KEY=your_backup_encryption_hex    # openssl rand -hex 32
ALLOW_SEED=false                                    # প্রোডাকশনে অবশ্যই false
GEMINI_API_KEY=your_gemini_api_key_here             # ঐচ্ছিক (AI রোস্টার পার্সিং)
ERROR_WEBHOOK_URL=                                  # ঐচ্ছিক (Critical error webhook)
RBAC_MODE=audit                                     # 'audit' অথবা 'off'
```

### ৩. ডাটাবেস স্কিমা পুশ ও ডেভ সার্ভার চালু
```bash
npm run db:push
# কেবল ডেভেলপমেন্টে সিড ডেটা চাইলে (.env-এ ALLOW_SEED=true দিয়ে):
npm run db:seed
npm run dev
```
ব্রাউজারে `http://localhost:3000` ওপেন করুন।

---

## 🐧 ৯. Red Hat Linux (RHEL 8/9) সার্ভারে সম্পূর্ণ সেটআপ ও ডিপ্লয়মেন্ট গাইড

### ক. প্রথমবার নতুন RHEL 8/9 সার্ভারে সেটআপ (Fresh Server Setup)

#### ১. সিস্টেম প্যাকেজ, Node.js (>=26) এবং PM2 ইনস্টলেশন
```bash
sudo dnf update -y
sudo dnf install -y git curl tar postgresql-server nginx openssl

# Node.js >= 26 ইনস্টল (nvm ব্যবহার করে):
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
source ~/.bashrc
nvm install 26
node -v

# গ্লোবাল PM2 ইনস্টল:
npm install -g pm2
```

#### ২. PostgreSQL সেটআপ ও ডাটাবেস তৈরি
```bash
sudo postgresql-setup --initdb
sudo systemctl enable --now postgresql

sudo -u postgres psql -c "CREATE USER jb_user WITH PASSWORD '<your_strong_db_password>';"
sudo -u postgres psql -c "CREATE DATABASE lhn_db OWNER jb_user;"
```

#### ৩. প্রোজেক্ট ক্লোন, `.env` সুরক্ষা ও প্রোডাকশন বিল্ড
```bash
mkdir -p ~/apps && cd ~/apps
git clone https://github.com/syedarifulislamemon2010/Late-Sitting-Holiday-Night-Duty.git
cd Late-Sitting-Holiday-Night-Duty

npm install
cp .env.example .env
chmod 600 .env
nano .env
```
RHEL প্রোডাকশনের জন্য `.env`-এ বিশেষভাবে লক্ষ্য রাখুন:
- `DATABASE_URL=postgresql://jb_user:<your_strong_db_password>@127.0.0.1:5432/lhn_db`
- `NEXTAUTH_SECRET` এবং `CRON_SECRET` অবশ্যই শক্তিশালী র‍্যান্ডম স্ট্রিং হতে হবে।
- অ্যাপ Nginx রিভার্স প্রক্সির পেছনে চলবে এবং কেবল `127.0.0.1:3000`-এ বাইন্ড থাকবে, তাই `TRUST_PROXY_HEADERS=true` দিন।
- `ALLOW_SEED=false` রাখুন।

এবার স্কিমা পুশ ও বিল্ড করুন:
```bash
mkdir -p logs
npm run db:push
npm run build
```

#### ৪. PM2 দিয়ে অ্যাপ চালু ও সিস্টেম রিবুটে অটো-স্টার্ট (`ecosystem.config.cjs`)
এই রিপোজিটরির `ecosystem.config.cjs` অনুযায়ী প্রসেসের নাম **`office-work`**, `exec_mode: 'fork'` ও `instances: 1`, পোর্ট `3000`, হোস্টনেম `127.0.0.1`, এবং মেমোরি লিমিট `1G`।
```bash
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup systemd
# উপরোক্ত কমান্ড যে sudo কমান্ড আউটপুট দেবে তা কপি করে রান করুন
```

#### ৫. Nginx রিভার্স প্রক্সি ও RHEL SELinux / ফায়ারওয়াল সেটআপ
```bash
sudo setsebool -P httpd_can_network_connect 1
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload

sudo nginx -t
sudo systemctl enable --now nginx
```

---

### খ. নিয়মিত কোড আপডেট ও জিরো-ডাউনটাইম রিলোড কমান্ড (Quick Update Commands)

প্রতিদিনের স্বাভাবিক কোড আপডেটের সময় RHEL সার্ভারে প্রোজেক্ট ডিরেক্টরিতে গিয়ে চালান:
```bash
git pull origin main
npm run build
pm2 reload office-work
```

যদি সার্ভারে `package-lock.json` মডিফাই হয়ে কনফ্লিক্ট দেখায় বা নতুন প্যাকেজ যুক্ত হয়ে থাকে, তবে এক কমান্ডে পরিষ্কারভাবে আপডেট করতে চালান:
```bash
git checkout package-lock.json && git pull origin main && npm install && npm run build && pm2 reload office-work
```

আপডেটের পর সার্ভার সচল কি না তাৎক্ষণিক যাচাই:
```bash
curl -I http://127.0.0.1:3000/api/health
pm2 status office-work
```

---

## 🔄 ১০. প্রোডাকশন ডাটাবেস মাইগ্রেশন ও ডুপ্লিকেট রেজোলিউশন পলিসি

> [!CAUTION]
> প্রোডাকশন ডাটাবেসে সরাসরি অযাচাইকৃত `drizzle-kit push` চালানো ঝুঁকিপূর্ণ কারণ এটি কলাম ড্রপ বা টাইপ পরিবর্তনের আগে রোলব্যাক স্ক্রিপ্ট তৈরি করে না। প্রোডাকশন মাইগ্রেশনের আগে অবশ্যই `pg_dump` ব্যাকআপ নিন।

### ধাপ ১: মাইগ্রেশন ফাইলসমূহ (`src/db/migrations/` ও `docs/migrations-proposed/`)
- রিপোজিটরিতে `0000_tired_menace.sql` থেকে `0010_employee_file_no_bn.sql` পর্যন্ত **১১টি Drizzle মাইগ্রেশন** এবং `docs/migrations-proposed/`-এ কনকারেন্ট ইউনিক ইনডেক্স, `numeric(12,2)` মানি ও `LoginAttempt` মাইগ্রেশন স্ক্রিপ্ট রয়েছে।
```bash
# ১. টাইপস্ক্রিপ্ট যাচাই ও SQL মাইগ্রেশন জেনারেট:
npx tsc --noEmit
npx drizzle-kit generate

# ২. ডুপ্লিকেট রেকর্ড অডিট (ইউনিক ইনডেক্সের আগে ০ রো নিশ্চিত করা জরুরি):
psql "$DATABASE_URL" -f scripts/check-duplicates.sql
```

### ধাপ ২: প্রোডাকশনে নিরাপদ কনকারেন্ট ইনডেক্স ও স্কিমা মাইগ্রেশন
```bash
psql "$DATABASE_URL" -f docs/migrations-proposed/0001_duties_unique_index.sql
psql "$DATABASE_URL" -f docs/migrations-proposed/0002_employees_bankid_unique.sql
psql "$DATABASE_URL" -f docs/migrations-proposed/0003_duties_money_numeric_12_2.sql
psql "$DATABASE_URL" -f docs/migrations-proposed/0004_durable_login_lockout.sql
```

---

## 💾 ১১. ব্যাকআপ, ডিজাস্টার রিকভারি (DR) ও রিস্টোর ড্রিল (`pg_dump`)

> [!IMPORTANT]
> প্রোডাকশনে পূর্ণ রিকভারির জন্য সর্বদা নেটিভ **`pg_dump` / `pg_restore`** ব্যবহার করুন (এবং ইন-অ্যাপ ব্যাকআপ `/backup` সবসময় AES-256-GCM এনক্রিপ্টেড)।

```bash
BACKUP_DIR="/var/backups/postgres"
sudo mkdir -p "$BACKUP_DIR"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/duty_portal_prod_${TIMESTAMP}.dump"

pg_dump "$DATABASE_URL" -Fc -v -f "$BACKUP_FILE"
```

রিস্টোর ড্রিল (Staging/DR DB-তে):
```bash
psql "$TARGET_DATABASE_URL" -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
pg_restore -v --clean --no-acl --no-owner -d "$TARGET_DATABASE_URL" "$BACKUP_FILE"
```

---

## ⏪ ১২. জরুরি রোলব্যাক পদ্ধতি (Emergency Rollback)

```bash
cd ~/apps/Late-Sitting-Holiday-Night-Duty
git log --oneline -n 5
git checkout <PREVIOUS_STABLE_COMMIT_HASH>
npm install && npm run build && pm2 reload office-work
curl -I http://127.0.0.1:3000/api/health
```

---

## 🚨 ১৩. প্রোডাকশন ট্রাবলশুটিং ও ইনসিডেন্ট রেসপন্স

- **SEV-1 (Critical)**: পুরো পোর্টাল অচল, লগইন অকার্যকর বা PostgreSQL সংযোগ বিচ্ছিন্ন।
- **SEV-2 (Major)**: অফিস অর্ডার সেভ, বিল জেনারেটর বা প্রিন্ট প্রিভিউ কাজ করছে না।
- **SEV-3 (Minor)**: নন-ক্রিটিক্যাল UI অসঙ্গতি।

দ্রুত চেক কমান্ড:
```bash
pm2 list && pm2 logs office-work --lines 100 --err
sudo systemctl status postgresql nginx
curl -s -i http://127.0.0.1:3000/api/health
```

---

## 🛡️ ১৪. সিকিউরিটি, CSP, সিক্রেট রোটেশন ও RBAC অডিটিং

- **SQL Injection ও XSS**: Drizzle ORM প্যারামিটারাইজড কুয়েরি, `isomorphic-dompurify` স্যানিটাইজেশন এবং জেনারেটেড HTML মেমো/অর্ডারে `escapeHtml`।
- **পাথ ট্র্যাভার্সাল ও রেট লিমিটিং**: ফাইল আপলোড/ডাউনলোডে `path.resolve` / `startsWith` বাউন্ডারি গার্ড এবং `src/proxy.ts`-এ টোকেন-বাকেট রেট লিমিটার (`BUCKET_CAPACITY = 300`, `20 tokens/sec`)।
- **CSP ও HSTS হেডার**: `src/proxy.ts`-এ `Content-Security-Policy` ও `Strict-Transport-Security` সেট করা হয়।
- **সিক্রেট রোটেশন**: `.env`-এ `NEXTAUTH_SECRET`, `BACKUP_ENCRYPTION_KEY`, `CRON_SECRET` বা `DATABASE_URL` বদলালে অবশ্যই `pm2 reload office-work --update-env` চালাতে হবে।
- **RBAC অডিট লগ**: `pm2 logs office-work --lines 200 | grep "\[RBAC AUDIT\] would-deny"` দিয়ে অডিট লগ দেখা যায়।

---

## 🧪 ১৫. টেস্টিং ও ভেরিফিকেশন পাইপলাইন

```bash
npm run verify              # typecheck + lint + সব Vitest ইউনিট/সিকিউরিটি টেস্ট + Next build
npm run typecheck           # tsc --noEmit
npm run lint                # ESLint কোড কোয়ালিটি চেক
npm run test                # ৪৫টি স্যুইটে ৫৩৮টি Vitest ইউনিট, নিরাপত্তা ও রিগ্রেশন টেস্ট
npm run test:integration    # vitest.integration.config.ts (src/tests/db-integration.integration.test.ts)
npm run build               # webpack প্রোডাকশন বিল্ড
```

> **নোট**: মোট ৪৬টি টেস্ট ফাইলের মধ্যে ৪৫টি `npm run test`-এ (`vitest.config.ts`) চলে (৫৩৮টি পাসিং টেস্ট) এবং ১টি (`db-integration.integration.test.ts`) আসল PostgreSQL-এ চলে। এছাড়া `tests/e2e/`-এ Playwright-এর ৫টি E2E স্পেক ফাইলে (`billing-pdf.spec.ts`, `duty-assignment.spec.ts`, `employee-management.spec.ts`, `leave-application.spec.ts`, `login-dashboard.spec.ts`) মোট **১১টি** `test()` কেস রয়েছে।

---

## 📐 ১৬. পূর্ণাঙ্গ সিস্টেম ডিজাইন, আর্কিটেকচার ও ডায়াগ্রাম Atlas

কোডবেসের প্রকৃত ফাইল (`src/app/*`, `src/services/*`, `src/repositories/*`, `src/db/schema.ts`, `src/lib/*`, `src/proxy.ts`, `nginx.conf`, `ecosystem.config.cjs`) বিশ্লেষণ করে অ্যাপ্লিকেশনটির সাথে প্রাসঙ্গিক **৪২টি ডায়াগ্রাম ও আর্কিটেকচার মডেল** নিচে দেওয়া হলো (যে দুটি মডেল এই অন-প্রিমিস ব্যাংক পোর্টালে প্রযোজ্য নয়, সেগুলো কারণসহ চিহ্নিত করা হয়েছে):

---

### ১. UML ডায়াগ্রামসমূহ (১৪টি — Structural ৭টি + Behavioral ৭টি)

#### ১.১ Class Diagram (Structural — Domain, Service & Repository)
```mermaid
classDiagram
    class Cell {
        +number id
        +string name
        +string description
    }
    class User {
        +number id
        +string username
        +string name
        +string role
        +string cellDuties
    }
    class Employee {
        +number id
        +string name
        +string nameEn
        +string designation
        +string designationShort
        +string bankId
        +string fileNoBn
        +number cellId
    }
    class Duty {
        +number id
        +number employeeId
        +string type
        +string date
        +number allowance1
        +number allowance2
        +number totalBill
        +string orderRef
    }
    class OfficeOrder {
        +number id
        +string orderRef
        +string orderDate
        +string category
        +string dutiesJson
        +string status
    }
    class LeaveApplication {
        +number id
        +string leaveType
        +string startDate
        +string endDate
        +string bankId
        +string delegateId
    }
    class DutyService {
        +calculateAllowances(type)
        +checkIsHoliday(dateStr)
        +checkIsClosingDay(dateStr)
        +createDuties(user, body, meta)
        +updateDuty(user, id, body, meta)
        +deleteDuty(user, id)
    }
    class HolidayRepository {
        +findByDate(dateStr)
        +findHolidaysByDates(dates)
    }
    class DutyRepository {
        +findExistingDuties(empIds, dates)
        +createBulk(duties, tx)
    }

    Cell "1" --> "*" Employee : contains
    User "*" <--> "*" Cell : _UserCells
    Employee "1" --> "*" Duty : performs
    User "1" --> "*" LeaveApplication : submits
    DutyService ..> HolidayRepository : checks holidays/closing
    DutyService ..> DutyRepository : persists tx
    DutyService ..> OfficeOrder : links orderRef
```

#### ১.২ Object Diagram (Structural — Runtime Bill Split & Seniority Instance Snapshot)
```mermaid
classDiagram
    class c9_Cell {
        id = 9
        name = "R09 Development Cell"
    }
    class emp_Shahinur {
        id = 102
        name = "Md Shahinur Rahman"
        designation = "SPO"
        bankId = "018273"
        totalDays = 4
    }
    class emp_Riazul {
        id = 101
        name = "Md Riazul Hasan"
        designation = "SPO"
        bankId = "021728"
        totalDays = 16
    }
    class splitMemo_A {
        orderRef = "1103/Dev/Bill/1"
        grandTotal = 7500
        status = "Generated"
    }
    class splitMemo_B {
        orderRef = "1103/Dev/Bill/2"
        grandTotal = 1800
        status = "Generated"
    }

    c9_Cell -- emp_Shahinur : member_rank_1
    c9_Cell -- emp_Riazul : member_rank_2
    emp_Shahinur ..> splitMemo_A : included_first_by_bankId
    emp_Riazul ..> splitMemo_A : part_1
    emp_Riazul ..> splitMemo_B : overflow_split_above_7500
```

#### ১.৩ Component Diagram (Structural)
```mermaid
flowchart LR
    subgraph Client["Next.js Client Components (Browser)"]
        Shell["AppShell & Multi-Tab Lock"]
        RosterUI["Roster & Calendar Picker UI"]
        BillingUI["Billing Split & Report UI"]
        FormsUI["Leave, Lunch, Closing, TAZ, Hardware, Training UI"]
        DocPreview["Offline PDFjs & ContentEditable DOCX Preview"]
    end

    subgraph SecurityLayer["Edge / Request Proxy (src/proxy.ts)"]
        JWT["NextAuth JWT Gate"]
        RL["Token-Bucket Rate Limiter"]
        CSP["CSP & Security Headers"]
    end

    subgraph APILayer["App Router API (50 route.ts / 82 Handlers)"]
        AuthAPI["/api/auth/*"]
        RosterAPI["/api/duties/* & /api/office-orders/*"]
        LeaveAPI["/api/leaves/*"]
        DocGenAPI["/api/documents/generate-*"]
        OpsAPI["/api/backup/*, /api/audit, /api/trash"]
    end

    subgraph CoreEngine["Services, Repositories & Pure Engines"]
        Services["src/services/*"]
        Engines["closing-day, budget-splitter, leave-calculator, seniority, docx/xlsx"]
        Repos["src/repositories/* + Drizzle ORM"]
    end

    PG[("PostgreSQL (19 Tables)")]
    FS[("Local Storage (uploads/ & backups/)")]

    Shell --> JWT --> RL --> CSP
    RosterUI & BillingUI & FormsUI & DocPreview --> SecurityLayer --> APILayer
    APILayer --> Services --> Engines --> Repos --> PG
    DocGenAPI & OpsAPI --> FS
```

#### ১.৪ Deployment Diagram (Structural — On-Premise RHEL 8/9 Intranet)
```mermaid
flowchart LR
    Browser["Bank Workstation Browser (Edge/Chrome + PWA)"] -->|"HTTP/HTTPS :80/:443 (Bank LAN)"| Firewall["RHEL firewalld + SELinux"]
    Firewall --> Nginx["Nginx Reverse Proxy (/ -> 127.0.0.1:3000)"]
    subgraph RHEL["Red Hat Enterprise Linux 8/9 Server"]
        Nginx -->|"proxy_pass + X-Real-IP"| PM2["PM2 Fork Process: office-work (Node 26.15.1, instances:1, max 1G)"]
        PM2 -->|"Drizzle TCP 127.0.0.1:5432"| DB[("PostgreSQL 15+ (lhn_db)")]
        PM2 -->|"Read/Write Disk"| Disk[("uploads/manuals, public/vendor/pdfjs, logs/")]
        Cron["Linux crontab / systemd"] -->|"POST /api/backup/cron + pg_dump -Fc"| Backups[("/var/backups/postgres/*.dump")]
    end
```

#### ১.৫ Package Diagram (Structural — `src/` Module Dependency Graph)
```mermaid
flowchart TD
    App["src/app/ (23 Pages + 50 API Routes)"]
    Components["src/components/ & src/hooks/ & src/context/"]
    Validations["src/validations/ (18 Zod Schemas)"]
    Services["src/services/ (7 Domain Services)"]
    Permissions["src/permissions/ & src/lib/rbac-audit.ts"]
    Repositories["src/repositories/ (6 Data Repositories)"]
    Libs["src/lib/ (34 Pure & Infrastructure Utilities)"]
    DB["src/db/schema.ts (19 Tables & Relations)"]
    Constants["src/constants/ (rates, holidays, designations)"]

    App --> Components
    App --> Validations
    App --> Services
    App --> Permissions
    Components --> Libs
    Components --> Constants
    Services --> Repositories
    Services --> Libs
    Services --> Validations
    Repositories --> DB
    Libs --> DB
    Libs --> Constants
```

#### ১.৬ Composite Structure Diagram (Structural — Roster & Billing Assembly)
```mermaid
flowchart TB
    subgraph RosterBillingSubsystem["Roster & Billing Composite Subsystem"]
        direction LR
        P1(["Port: Duty Form Input"]) --> Hook["useDutyAssignment / useBillingData"]
        P2(["Port: Holiday Feed"]) --> ClosingPort["closing-day + getHolidayStatus"]
        Hook --> ClosingPort
        Hook --> ConflictPort["check-conflicts API & Tx Guard"]
        Hook --> SplitterPort["budget-splitter (৳7,500 Max Memo)"]
        SplitterPort --> SeniorityPort["compareEmployeesBySeniority"]
        SeniorityPort --> OutputPort(["Port: HTML Print / .docx Stream"])
    end
```

#### ১.৭ Profile Diagram (Structural — Codebase Architectural Stereotypes)
```mermaid
classDiagram
    class AppRouterPage {
        <<stereotype>>
        client_shell_or_ssr
        rbac_session_aware
    }
    class RouteHandler {
        <<stereotype>>
        zod_input_validated
        auditRbacRequest_hooked
        generic_api_error_safe
    }
    class DomainService {
        <<stereotype>>
        db_transaction_boundary
        business_rule_enforcer
    }
    class DrizzleRepository {
        <<stereotype>>
        parameterized_queries
        indexed_lookups
    }
    class PureCalculatorEngine {
        <<stereotype>>
        side_effect_free
        vitest_unit_tested
    }
```

#### ১.৮ Use Case Diagram (Behavioral)
```mermaid
flowchart LR
    ADMIN["ADMIN (সিস্টেম অ্যাডমিন)"]
    USER["USER (সেল অপারেটর / ইনচার্জ)"]
    EMP["EMPLOYEE (কর্মকর্তা)"]
    CRON["Cron / System Scheduler"]

    subgraph PortalBoundary["JB Automation Portal System Boundary"]
        UC1(("লগইন ও প্রোফাইল"))
        UC2(("সেল, ইউজার ও ডিরেক্টরি পরিচালনা"))
        UC3(("ডিউটি রোস্টার ও অফিস অর্ডার"))
        UC4(("বিল মেমো ও ৳7,500 স্প্লিট"))
        UC5(("লাঞ্চ, ক্লোজিং ও ট্রেইনিং বিল"))
        UC6(("হার্ডওয়্যার ও TAZ ফরম"))
        UC7(("ছুটির আবেদন C/L ও O/L"))
        UC8(("অ্যানালিটিক্স ও আমার পোর্টাল"))
        UC9(("অডিট লগ, ট্র্যাশ ও ব্যাকআপ"))
        UC10(("অটোমেটেড ক্রন ব্যাকআপ"))
    end

    ADMIN --> UC1 & UC2 & UC3 & UC4 & UC5 & UC6 & UC7 & UC8 & UC9
    USER --> UC1 & UC3 & UC4 & UC5 & UC6 & UC7 & UC8
    EMP --> UC1 & UC7 & UC8
    CRON --> UC10
```

#### ১.৯ Sequence Diagram (Behavioral — Duty Assignment, Closing-Day Guard & Audit)
```mermaid
sequenceDiagram
    actor Operator as Cell Operator (Browser)
    participant UI as EmployeeCalendarPicker / Panel
    participant Proxy as src/proxy.ts (JWT + RateLimit)
    participant ConflictAPI as POST /api/duties/check-conflicts
    participant DutyAPI as POST /api/duties
    participant Service as DutyService.createDuties
    participant Repo as HolidayRepo & DutyRepo
    participant DB as PostgreSQL

    Operator->>UI: Select Duty Type & Dates
    UI->>Proxy: POST /api/duties/check-conflicts
    Proxy->>ConflictAPI: Verified JWT Token
    ConflictAPI->>Service: checkIsHoliday & checkIsClosingDay
    Service->>Repo: Lookup Holiday Overrides & Existing Duties
    ConflictAPI-->>UI: Conflicts / Closing-Day Warning (if any)

    Operator->>UI: Click Save Assignment
    UI->>Proxy: POST /api/duties
    Proxy->>DutyAPI: Verified Request
    DutyAPI->>Service: Zod Parse + Cell Scope Check
    Service->>DB: BEGIN TRANSACTION
    Service->>Service: Reject Holiday LateSitting / ClosingDay LateSitting / Duplicate / LeaveOverlap
    Service->>DB: INSERT Duty Rows + INSERT AuditLog
    DB-->>Service: COMMIT
    Service-->>DutyAPI: Created Duty List
    DutyAPI-->>UI: HTTP 201 Created
```

#### ১.১০ Activity Diagram (Behavioral — Leave Application `C/L` vs `O/L` & Sandwich Flow)
```mermaid
flowchart TD
    Start(["কর্মকর্তা /leave পেজ ওপেন"]) --> SelectCat{"ছুটির ক্যাটাগরি নির্বাচন"}
    SelectCat -->|"নৈমিত্তিক ছুটি (C/L)"| SubCL["Sub-type: CASUAL / POST_FACTO / STATION_LEAVE"]
    SelectCat -->|"সাধারণ ছুটি (O/L)"| QuotaModal{"২০/২০ নৈমিত্তিক ছুটি শেষ হয়েছে?"}
    QuotaModal -->|"না / বাতিল"| RevertCL["নৈমিত্তিক ছুটিতে ফেরত"] --> SubCL
    QuotaModal -->|"হ্যাঁ, নিশ্চিত"| SubOL["Sub-type: ORDINARY / ORDINARY_POST_FACTO / ORDINARY_STATION_LEAVE"]
    SubCL & SubOL --> Dates["শুরু ও শেষ তারিখ + কাভারিং অফিসার নির্বাচন"]
    Dates --> Sandwich["leave-calculator: কর্মদিবস ও স্যান্ডউইচ ছুটি গণনা"]
    Sandwich --> Preview["লাইভ আবেদনপত্র প্রিভিউ ও ইন-লাইন এডিট"]
    Preview --> Action{"সংরক্ষণ নাকি এক্সপোর্ট?"}
    Action -->|"Save"| DB["POST /api/leaves -> LeaveApplication + Notify Delegate"]
    Action -->|"Export"| Doc["Print / DOCX Download"]
```

#### ১.১১ State Machine Diagram (Behavioral — OfficeOrder Lifecycle & Login Lockout)
```mermaid
stateDiagram-v2
    [*] --> Draft : Roster Assignment Created
    Draft --> Generated : POST /api/office-orders or Bill Split
    Generated --> Printed : Printed / Previewed
    Printed --> Approved : Marked Approved / Memo Issued
    Draft --> Deleted : Soft Delete
    Generated --> Deleted : Soft Delete to Trash Table
    Approved --> Deleted : Admin Soft Delete to Trash Table
    Deleted --> Generated : Restore via /api/trash
    Deleted --> [*] : Permanent Purge

    state "LoginAttempt Brute-Force State" as AuthState {
        [*] --> Clean
        Clean --> CountingFailures : Invalid Password (count 1..4)
        CountingFailures --> Locked15m : count >= 5
        Locked15m --> Clean : lockedUntil Expired or Success
    }
```

#### ১.১২ Communication Diagram (Behavioral)
```mermaid
flowchart LR
    UI["1: Roster UI Hook"] -->|"2: check-conflicts(empId, dates)"| Conflict["CheckConflicts Handler"]
    Conflict -->|"3: checkIsHoliday / checkIsClosingDay"| DutySvc["DutyService"]
    DutySvc -->|"4: findByDate(date)"| HolidayRepo["HolidayRepository"]
    UI -->|"5: POST /api/duties"| DutySvc
    DutySvc -->|"6: createBulk(tx)"| DutyRepo["DutyRepository"]
    DutySvc -->|"7: logActivity(CREATE)"| Audit["AuditLogger"]
    UI -->|"8: POST /api/office-orders"| OrderRepo["OfficeOrderRepository"]
```

#### ১.১৩ Interaction Overview Diagram (Behavioral)
```mermaid
flowchart TD
    S(["Start"]) --> Login["Ref: Auth & LoginAttempt Interaction"]
    Login --> TabGuard{"Ref: Multi-Tab BroadcastChannel Check"}
    TabGuard -->|"Same Page in Other Tab"| Warn["Warning Banner & Input Lock"]
    TabGuard -->|"Active Tab OK"| RoleGate{"User Role?"}
    RoleGate -->|"ADMIN / USER"| Ops["Ref: Roster / Billing / Bill-Sheets / Requisitions"]
    RoleGate -->|"EMPLOYEE"| EmpPortal["Ref: My-Portal & Leave Application"]
    Ops & EmpPortal --> Export["Ref: Offline PDF / Print / DOCX / Audit"]
```

#### ১.১৪ Timing Diagram (Behavioral — Session, Lockout, Rate Limit & Multi-Tab Timers)
```mermaid
sequenceDiagram
    participant T0 as t=0m (Login)
    participant Idle as Idle Watchdog (15m)
    participant Rate as Token Bucket (50ms/token)
    participant Tab as Multi-Tab Channel (Heartbeat)
    participant JWT as NextAuth JWT (8h MaxAge)

    T0->>JWT: Issue Session Cookie (maxAge = 8 hours)
    T0->>Idle: Start Inactivity Timer (timeout = 15 minutes)
    T0->>Rate: Initialize Bucket (capacity = 300 tokens, cleanup = 5m)
    T0->>Tab: Claim Tab Ownership for Current Pathname
    Note over Idle,JWT: Any API lockout in LoginAttempt persists for 15 minutes across restarts
```

---

### ২. ডেটা ও ডেটাবেজ ডায়াগ্রাম (৫টি)

#### ২.১৫ ERD (Entity-Relationship Diagram — High-Level ১৯ টেবিল)
```mermaid
erDiagram
    CELL ||--o{ EMPLOYEE : "has members"
    CELL }o--o{ USER : "_UserCells"
    USER ||--o| EMPLOYEE : "linked profile"
    EMPLOYEE ||--o{ DUTY : "assigned"
    USER ||--o{ LEAVE_APPLICATION : "submits"
    CELL ||--o{ LUNCH_BILL : "monthly sheet"
    USER ||--o{ HARDWARE_REQUISITION : "requests"
    HARDWARE_REQUISITION ||--o{ HARDWARE_REQUISITION_ITEM : "contains"
    USER ||--o{ TAZ_COMMITTEE_FORM : "submits"
    USER ||--o{ TRAINING_BILL : "claims"
    OFFICE_ORDER ||--o{ DUTY : "referenced by orderRef"
    HOLIDAY ||--o{ DUTY : "governs date rules"
    EXECUTIVE ||--o{ OFFICE_ORDER : "addressed in copies"
    AUDIT_LOG ||--o{ USER : "tracks actions"
    TRASH ||--o{ OFFICE_ORDER : "archives deleted"
    DOCUMENT ||--o{ OFFICE_ORDER : "generated artifact"
    MANUAL_DOCUMENT ||--o{ USER : "uploaded manual"
    LOGIN_ATTEMPT ||--o{ USER : "locks brute-force"
```

#### ২.১৬ EERD (Enhanced Entity-Relationship Diagram — Specialization/Subtypes)
```mermaid
flowchart TD
    DutyBase["Duty (Supertype): id, employeeId, date, totalBill, orderRef"]
    DutyBase --> LS["LATE_SITTING (৳300, blocked on Holiday & Closing Day)"]
    DutyBase --> HD["HOLIDAY (৳500, allowed only on Holiday/Weekend)"]
    DutyBase --> NS["NIGHT_SHIFT (৳1000, allowed any day except LS conflict)"]

    LeaveBase["LeaveApplication (Supertype): id, startDate, endDate, delegateId"]
    LeaveBase --> CL["C/L Subtypes: CASUAL, POST_FACTO, STATION_LEAVE"]
    LeaveBase --> OL["O/L Subtypes: ORDINARY, ORDINARY_POST_FACTO, ORDINARY_STATION_LEAVE"]

    DocBase["Portal Document Store"]
    DocBase --> GenDoc["Document (Auto-generated PDFs)"]
    DocBase --> ManDoc["ManualDocument (Uploaded PDF/DOCX/XLSX/PNG + isVisibleToUsers)"]
```

#### ২.১৭ DFD (Data Flow Diagram — Level 0, Level 1, Level 2)

**DFD Level 0 (Context Diagram):**
```mermaid
flowchart LR
    Admin["Admin / Cell Operator"] -->|"Roster, Employees, Holidays, Docs, Requisitions"| Portal(("0. JB Automation Portal"))
    Employee["Officer / Employee"] -->|"Leave Request, Training Bill, Portal Query"| Portal
    Scheduler["Linux Cron"] -->|"CRON_SECRET Trigger"| Portal
    Portal -->|"Office Orders, Split Bill Memos, DOCX/PDF, Reports"| Admin
    Portal -->|"My-Portal Summary, Leave Slip, Notifications"| Employee
    Portal -->|"AES-256-GCM Encrypted JSON Dump"| Scheduler
```

**DFD Level 1 (Core Processes & Data Stores):**
```mermaid
flowchart LR
    Actor(["Users / Admins"]) --> P1(("1.0 Auth & RBAC"))
    P1 --> DS1[("D1: User / LoginAttempt")]
    Actor --> P2(("2.0 Roster & Closing Check"))
    P2 --> DS2[("D2: Duty / Holiday / Employee")]
    P2 --> P3(("3.0 Billing & ৳7,500 Splitter"))
    P3 --> DS3[("D3: OfficeOrder / Document")]
    Actor --> P4(("4.0 Leave, Lunch, Closing, TAZ, Hardware, Training"))
    P4 --> DS4[("D4: Leave / Lunch / Requisition / Training Tables")]
    P2 & P3 & P4 --> P5(("5.0 Audit, Notifications & Search"))
    P5 --> DS5[("D5: AuditLog / Trash")]
    Admin(["System Admin / Cron"]) --> P6(("6.0 Encrypted Backup & Restore"))
    P6 --> DS1 & DS2 & DS3 & DS4
```

**DFD Level 2 (Process 3.0 Billing & Closing-Day / Splitter Breakdown):**
```mermaid
flowchart TD
    InDuties["Accepted Duty Rows"] --> P3_1(("3.1 Filter by OrderRef & Print Category"))
    DS_Emp[("Employee Table")] --> P3_2(("3.2 Match BankId, FileNo & Unicode Name"))
    P3_1 --> P3_2
    P3_2 --> P3_3(("3.3 Sort via compareEmployeesBySeniority"))
    P3_3 --> P3_4{"3.4 Total > ৳7,500?"}
    P3_4 -->|"Yes"| P3_5(("3.5 Split Sub-Memos <= ৳7,500"))
    P3_4 -->|"No"| P3_6(("3.6 Single Bill Memo"))
    P3_5 & P3_6 --> P3_7(("3.7 Render Legal Print & Consolidated Report"))
```

#### ২.১৮ Database Schema Diagram (Physical Columns, Types, Constraints & Indexes)
```mermaid
erDiagram
    Cell {
        serial id PK
        text name UK
        text description
        timestamp createdAt
    }
    User {
        serial id PK
        text username UK
        text password
        text name
        text nameEn
        text role
        text cellDuties
    }
    Employee {
        serial id PK
        text name
        text nameEn
        text designation
        text designationEn
        text designationShort
        text bankId
        text fileNo
        text fileNoBn
        integer cellId FK
        integer userId FK
    }
    Duty {
        serial id PK
        integer employeeId FK
        text type
        text date
        numeric allowance1
        numeric allowance2
        numeric totalBill
        text orderRef
    }
    OfficeOrder {
        serial id PK
        text orderRef UK
        text orderDate
        text category
        text dutiesJson
        text contentJson
        text status
    }
    LeaveApplication {
        serial id PK
        text leaveType
        text startDate
        text endDate
        text bankId
        text delegateId
        integer userId FK
    }
    TrainingBill {
        serial id PK
        integer requesterUserId FK
        text trainingMode
        text trainingTopic
        integer workingDays
        integer totalAmount
        text signatureDate
    }
    LoginAttempt {
        serial id PK
        text key UK
        text username
        integer count
        timestamp lockedUntil
    }

    Cell ||--o{ Employee : "cellId"
    User ||--o| Employee : "userId"
    Employee ||--o{ Duty : "employeeId"
    User ||--o{ LeaveApplication : "userId"
    User ||--o{ TrainingBill : "requesterUserId"
```

#### ২.১৯ Data Lineage Diagram
```mermaid
flowchart LR
    SrcEmp["Employee Master (name, designation, bankId, fileNoBn)"] --> Roster["Roster Entry (Duty Rows)"]
    SrcHol["Holiday Table + DEFAULT_HOLIDAYS + ClosingDay Rule"] --> Roster
    Roster -->|"Saved as Duty + Order"| Order["OfficeOrder (dutiesJson + contentJson)"]
    Order -->|"Memo Split <= ৳7,500"| Bill["Billing Ledger & Sub-Memos"]
    Bill & SrcEmp -->|"Unicode Clean + Seniority Sort"| Reports["Consolidated Daily & Payee Reports"]
    Reports --> Outputs["Print Preview / HTML PDF / .docx / CSV Export"]
```

---

### ৩. প্রসেস ও ওয়ার্কফ্লো ডায়াগ্রাম (৫টি)

#### ৩.২০ Flowchart (ব্যাংক ক্লোজিং দিবস ও ডিউটি ধরন যাচাই)
```mermaid
flowchart TD
    Start(["তারিখ ও ডিউটি টাইপ নির্বাচন"]) --> CheckHol{"শুক্র/শনি বা সরকারি ছুটি?"}
    CheckHol -->|"হ্যাঁ (Holiday)"| HolDuty{"ডিউটি টাইপ?"}
    HolDuty -->|"LATE_SITTING"| Block1["ব্লক: ছুটির দিনে লেট সিটিং নয়"]
    HolDuty -->|"HOLIDAY / NIGHT_SHIFT"| Allow1["অনুমোদিত"]

    CheckHol -->|"না (Working Day)"| Check30{"তারিখ কি ৩০ জুন বা ৩০ ডিসেম্বর?"}
    Check30 -->|"হ্যাঁ"| BlockClosing["ব্যাংক ক্লোজিং দিবস: LATE_SITTING ব্লক (২৯ তারিখ অনুমোদিত)"]
    Check30 -->|"না"| CheckPrev{"৩০ তারিখ কি ছুটির দিন ছিল এবং এটি ঠিক আগের শেষ কর্মদিবস?"}
    CheckPrev -->|"হ্যাঁ"| BlockShifted["কার্যকর ক্লোজিং দিবস: LATE_SITTING ব্লক"]
    CheckPrev -->|"না"| CheckType{"ডিউটি টাইপ?"}
    CheckType -->|"HOLIDAY"| BlockWork["ব্লক: কর্মদিবসে হলিডে ডিউটি নয়"]
    CheckType -->|"LATE_SITTING / NIGHT_SHIFT"| Allow2["অনুমোদিত (নাইট/লেট দ্বন্দ্ব ও ছুটি চেক সাপেক্ষে)"]
```

#### ৩.২১ BPMN (End-to-End Monthly Duty to Bill Settlement Process)
```mermaid
flowchart LR
    StartEvent((Start)) --> T1["Task: Assign Monthly Roster"]
    T1 --> GW1{"Gateway: Conflict or Closing Day?"}
    GW1 -->|"Blocked"| T1
    GW1 -->|"Valid"| T2["Task: Generate & Print Office Order"]
    T2 --> T3["Task: Auto-Sync Billing Tab"]
    T3 --> GW2{"Gateway: Amount > ৳7,500?"}
    GW2 -->|"Yes"| T4["Task: Split Sub-Memos"]
    GW2 -->|"No"| T5["Task: Single Bill Memo"]
    T4 & T5 --> T6["Task: Generate Legal Print / .docx & Update Status"]
    T6 --> EndEvent(((End)))
```

#### ৩.২২ Swimlane Diagram (Cross-Functional Roles)
```mermaid
flowchart LR
    subgraph Lane1["Employee (কর্মকর্তা)"]
        L1A["Submit Leave / View My-Portal"]
        L1B["Print/Export Leave Form"]
    end
    subgraph Lane2["Cell Operator (অপারেটর)"]
        L2A["Enter Duties & Create Office Order"]
        L2B["Generate Bill Memos / Lunch / Closing"]
    end
    subgraph Lane3["System Engine (Next.js + Services)"]
        L3A["Closing-Day, Conflict, Leave & ৳7,500 Split Checks"]
        L3B["Generate Notifications & DOCX/HTML"]
    end
    subgraph Lane4["Admin & PostgreSQL"]
        L4A["Manage Cells, Users, Trash & Audits"]
        L4B["Transactional DB Commit + Encrypted Backup"]
    end

    L1A --> L3A --> L4B
    L2A --> L3A --> L3B --> L2B --> L4B
    L4A --> L4B
```

#### ৩.২৩ Value Stream Map (VSM — Manual Paper Process vs Automated Portal)
```mermaid
flowchart LR
    Old["আগের ম্যানুয়াল ধাপ: হাতে রোস্টার হিসাব + MS Word টাইপিং + ম্যানুয়াল ৳7,500 ভাগ + আলাদা ছুটি খাতা"] -->|"ডিজিটাল রূপান্তর"| New1["১. ১-ক্লিক রোস্টার ও কনফ্লিক্ট গার্ড"]
    New1 --> New2["২. অটোমেটিক অফিস অর্ডার ও বিল সিঙ্ক"]
    New2 --> New3["৩. স্বয়ংক্রিয় ৳7,500 স্প্লিট ও সিনিয়রিটি সর্ট"]
    New3 --> New4["৪. তাৎক্ষণিক Print / .docx / Audit Trail"]
```

#### ৩.২৪ SIPOC Diagram (Suppliers, Inputs, Process, Outputs, Customers)

| **Suppliers (সরবরাহকারী)** | **Inputs (ইনপুট)** | **Process (প্রক্রিয়া)** | **Outputs (আউটপুট)** | **Customers (গ্রাহক)** |
| :--- | :--- | :--- | :--- | :--- |
| Cell Incharge / Operators | Employee roster, duty dates, cell assignments | Validate working/closing days, deduplicate, compute allowances | Printed/DOCX Office Orders (`অফিস আদেশ`) | Online Banking Dept. Officers |
| HR / Govt. Gazette | Holiday calendar, special working day overrides | Merge DB overrides + default 2026/2027 holiday lists | Split Bill Memos (`<= ৳7,500`), Legal Print | Accounts & Finance / Audit |
| Officers (`EMPLOYEE`) | Leave dates (`C/L` or `O/L`), delegate selection, training details | Check quota & sandwich days, compute training/lunch totals | Leave Applications, Training Bills, My-Portal Logs | Covering Officers, AGM/DGM/GM |
| Linux Cron / Admin | `CRON_SECRET`, `BACKUP_ENCRYPTION_KEY` | Encrypted snapshot + `pg_dump` + Audit trail | AES-256-GCM Backup, `AuditLog`, System Health | IT Ops & Bank Security Team |

---

### ৪. সিস্টেম ও নেটওয়ার্ক আর্কিটেকচার ডায়াগ্রাম (৫টির মধ্যে ৪টি রিল্যাটেড, ১টি প্রযোজ্য নয়)

#### ৪.২৫ C4 Model (Context, Container, Component, Code)

**C4 Level 1 — System Context:**
```mermaid
flowchart TD
    Staff["Bank Officers & Cell Operators"] -->|"Uses Portal (LAN Browser)"| System["JB Automation Portal"]
    Admin["Department Admin / SysAdmin"] -->|"Manages Users, Backups & RHEL"| System
    System -->|"Optional AI Roster OCR"| Gemini["Google Gemini Vision API"]
    System -->|"Optional Error Alerts"| Webhook["Internal Alert Webhook"]
```

**C4 Level 2 — Containers:**
```mermaid
flowchart TD
    WebUI["Next.js 16 React 19 Web & PWA Container"] -->|"JSON / REST over HTTP"| APIServer["Node 26 PM2 Container (office-work :3000)"]
    APIServer -->|"TCP 127.0.0.1:5432 (Drizzle)"| PgDB[("PostgreSQL 15+ Container (19 Tables)")]
    APIServer -->|"Disk I/O"| LocalFS[("uploads/ & public/vendor/pdfjs/")]
```

**C4 Level 3 — Components (Backend Services):**
```mermaid
flowchart LR
    API["Route Handlers"] --> DS["DutyService"] & ES["EmployeeService"] & LS["LeaveService"] & LBS["LunchBillService"] & OS["OfficeOrderService"]
    DS --> DR["DutyRepository"] & HR["HolidayRepository"]
    ES --> ER["EmployeeRepository"]
    LS --> LR["LeaveRepository"]
    OS --> OR["OfficeOrderRepository"]
```

**C4 Level 4 — Code Level (Example: `src/lib/closing-day.ts` -> `DutyService`):**
```mermaid
classDiagram
    class closing_day {
        +getClosingCandidateDatesWindow(dateStr)
        +getEffectiveClosingDate(year, month, fn)
        +isBankClosingDay(dateStr, fn)
        +isBankClosingDayAsync(dateStr, fnAsync)
        +getClosingDayLateSittingMessage(dateStr)
    }
    DutyService --> closing_day : invokes_before_insert_and_update
    getHolidayStatus --> closing_day : computes_isClosingDay_flag
```

#### ৪.২৬ System Architecture Diagram
```mermaid
flowchart TB
    Presentation["Presentation Layer: 23 App Pages, Sidebar/AppShell, Live Print Sheets, Offline PDFjs"]
    Security["Security Middleware: src/proxy.ts (JWT Auth, Rate Limiter, CSP/HSTS) + multi-tab-channel"]
    Validation["API & Zod Validation Layer: 50 Route Files (82 HTTP Handlers) + 18 Zod Schemas + rbac-audit"]
    Business["Business Logic Layer: 7 Services + ClosingDay + BudgetSplitter + LeaveCalculator + Seniority + DOCX/XLSX"]
    Data["Data Access Layer: 6 Repositories + Drizzle ORM + pg_dump/AES-256-GCM Backup"]
    Storage[("PostgreSQL 15+ (19 Tables) + Local Disk Uploads")]

    Presentation --> Security --> Validation --> Business --> Data --> Storage
```

#### ৪.২৭ Network Topology Diagram (Intranet Topology)
```mermaid
flowchart LR
    Workstations["Bank Intranet LAN Workstations"] -->|"TCP :80 / :443"| Firewall["RHEL firewalld + SELinux httpd_can_network_connect"]
    Firewall --> Nginx["Nginx Reverse Proxy (Server Host)"]
    Nginx -->|"127.0.0.1:3000 (TRUST_PROXY_HEADERS=true)"| App["PM2 office-work (127.0.0.1 Bound)"]
    App -->|"127.0.0.1:5432"| Postgres[("Local PostgreSQL Server")]
    App -.->|"Optional Outbound HTTPS"| External["Gemini API / ERROR_WEBHOOK_URL"]
```

#### ৪.২৮ Cloud Architecture Diagram (AWS / Azure / GCP)
> ⚠️ **প্রযোজ্য নয় (Not Applicable):** JB Automation Portal জনতা ব্যাংক পিএলসি.-এর অভ্যন্তরীণ ইন্ট্রানেট পলিসি ও ব্যাংকিং ডেটা সুরক্ষার কারণে কোনো পাবলিক ক্লাউডে (AWS/Azure/GCP) হোস্ট করা নয়; এটি সম্পূর্ণভাবে অন-প্রিমিস **Red Hat Enterprise Linux (RHEL 8/9)** সার্ভারে (`Nginx + PM2 + PostgreSQL`) পরিচালিত।

#### ৪.২৯ Block Diagram
```mermaid
flowchart LR
    B1["Auth & Session Block (NextAuth, LoginAttempt, Proxy)"] --> B2["Master Data Block (Cells, Employees, Executives, Holidays)"]
    B2 --> B3["Core Automation Block (Roster, Billing Splitter, Leave, Lunch, Closing, Training, Hardware, TAZ)"]
    B3 --> B4["Document & Print Block (OfficeOrder, DOCX, ExcelJS, Offline PDFjs)"]
    B4 --> B5["Governance & DR Block (AuditLog, RBAC Audit, Trash, Encrypted Backup/Cron)"]
```

---

### ৫. UI/UX ও নেভিগেশন ডায়াগ্রাম (৫টি)

#### ৫.৩০ Wireframe (AppShell + Dual-Pane Workspace & Live Preview)
```text
+----------------------------------------------------------------------------------+
| [JB Logo] জনতা ব্যাংক পিএলসি | JB Automation Portal    [Search Ctrl+K] [BN|EN] [Bell] [User] |
+-----------------------+----------------------------------------------------------+
| SIDEBAR (Collapsible) | BREADCRUMB: বিভাগ / বর্তমান পেজ               [Action Buttons] |
| --------------------- | +-------------------------+----------------------------+ |
| > মূল মেনু            | |   INPUT / CONTROL PANE  |   LIVE A4/LEGAL PREVIEW    | |
|   - ড্যাশবোর্ড       | |                         |                            | |
|   - অ্যানালিটিক্স     | |  1. Cell / Mode Select  |  জনতা ব্যাংক পিএলসি.        | |
|   - সেলসমূহ / কর্মকর্তাবৃন্দ |  2. Duty Type / Dates   |  অনলাইন ব্যাংকিং ডিপার্টমেন্ট| |
| > ছুটি ব্যবস্থাপনা    | |     (Calendar Grid)     |  অফিস আদেশ / বিল মেমো     | |
| > ডিউটি ও বিলিং       | |  3. Validation Alerts   |  [ContentEditable Table]   | |
| > বিল শিট (লাঞ্চ/ক্লোজিং) |     (Closing / Conflict)|                            | |
| > ফরম ও রিকুইজিশন    | |                         |  [Print] [Download .docx]  | |
| > আর্কাইভ ও সহায়তা    | +-------------------------+----------------------------+ |
+-----------------------+----------------------------------------------------------+
| Footer: অনলাইন ব্যাংকিং ডিপার্টমেন্ট | ২০২৬ (স্বয়ংক্রিয়ভাবে বর্তমান বাংলা সাল প্রদর্শিত)    |
+----------------------------------------------------------------------------------+
```

#### ৫.৩১ Mockup Specification (`DESIGN_TOKENS.md`)
- **ব্র্যান্ড রঙ**: Janata Bank Sovereign Blue `#0b5e9e` (Hover `#074778`, Dark `#053256`, Surface `#f0f7fc`).
- **ক্যাটাগরি ব্যাজ**: `LATE_SITTING` (নীল), `HOLIDAY` (গোলাপি/লাল), `NIGHT_SHIFT` (অ্যাম্বার/কমলা), `Closing Day` (বেগুনি)।
- **টাইপোগ্রাফি ও লেআউট**: UI (`Inter` + `Noto Sans Bengali`), প্রিন্ট ডকুমেন্ট (`Kalpurush` + `SolaimanLipi`, ২৪px হেডার -> ১৮px বিভাগ -> ১২px মূল বডি -> ১১px টেবিল সেল)। পূর্ণ বিবরণ [DESIGN_TOKENS.md](DESIGN_TOKENS.md)-এ সংরক্ষিত।

#### ৫.৩২ User Flow Diagram
```mermaid
flowchart TD
    Landing["/ অথবা /login"] --> Auth["Bank ID ও Password ইনপুট"]
    Auth -->|"Failed 5x"| Locked["১৫ মিনিট লকআউট"]
    Auth -->|"Success"| RoleCheck{"Role?"}
    RoleCheck -->|"ADMIN / USER"| Dash["/dashboard"]
    RoleCheck -->|"EMPLOYEE"| Portal["/my-portal"]
    Dash --> ChooseWork["Roster / Billing / Leave / Bill-Sheets / Requisitions"]
    Portal --> SelfLeave["/leave আবেদন ও ব্যক্তিগত ডিউটি"]
    ChooseWork & SelfLeave --> Preview["Live Preview & Inline Edit"]
    Preview --> FinalOut["Save -> Print PDF / Export .docx"]
```

#### ৫.৩৩ Site Map (২৩টি অ্যাপ রাউট)
```mermaid
flowchart LR
    Root["/ (Login Gate)"] --> Dash["/dashboard"]
    Root --> Login["/login"]
    Dash --> Core["মূল মেনু: /analytics, /cells, /employees, /executive"]
    Dash --> Leave["ছুটি: /leave"]
    Dash --> DutyBill["ডিউটি ও বিলিং: /roster, /billing"]
    Dash --> Sheets["বিল শিট: /lunch-bill, /closing-bill"]
    Dash --> Forms["ফরম ও রিকুইজিশন: /hardware-requisition, /taz-committee-form, /training-bill"]
    Dash --> Archive["আর্কাইভ ও সাপোর্ট: /documents, /documents/preview, /trash, /help"]
    Dash --> AdminOps["অ্যাডমিন ও পোর্টাল: /users, /audit, /backup, /my-portal"]
```

#### ৫.৩৪ Customer Journey Map (Operator & Employee Experience)

| ধাপ | ব্যবহারকারীর কাজ | পোর্টাল টাচপয়েন্ট | সহায়ক সুবিধা / সুরক্ষা |
| :--- | :--- | :--- | :--- |
| **১. প্রবেশ (Onboarding)** | ব্যাংক আইডি দিয়ে লগইন ও ভাষার পছন্দ নির্বাচন | `/login`, Topbar `BN \| EN` | ডিউরেবল `LoginAttempt` সুরক্ষা ও তাৎক্ষণিক ভাষা পরিবর্তন |
| **২. ডেটা প্রস্তুতি (Setup)** | সেল ও কর্মকর্তা খোঁজা বা যুক্ত করা | `/cells`, `/employees`, `Ctrl+K` | সেল-ভিত্তিক ফিল্টার, অটো-ডিফল্ট সেল, সিনিয়রিটি সর্ট |
| **৩. এন্ট্রি ও যাচাই (Entry)** | ডিউটি রোস্টার বা ছুটির আবেদন করা | `/roster`, `/leave`, `/training-bill` | ক্লোজিং-ডে গার্ড, কনফ্লিক্ট মোডাল, স্যান্ডউইচ ও `O/L` কোটা প্রম্পট |
| **৪. ডকুমেন্ট তৈরি (Output)** | অফিস আদেশ, বিল মেমো (`৳7,500` স্প্লিট) ও প্রিন্ট | `/billing`, `/documents/preview` | ইন-লাইন `contentEditable`, অফলাইন PDF ও `.docx` ডাউনলোড |
| **৫. তদারকি ও রিকভারি (Post)** | নোটিফিকেশন দেখা, অডিট ও ডিলিট পুনরুদ্ধার | Bell Icon, `/my-portal`, `/trash`, `/audit` | Self-notification ব্লক, রিসাইকেল বিন রিস্টোর, অডিট লগ |

---

### ৬. ডিসিশন ও লজিক ডায়াগ্রাম (৫টি)

#### ৬.৩৫ Decision Tree (ডিউটি অনুমোদন ও ভাতা হিসাব)
```mermaid
flowchart TD
    D["Duty Request"] --> T{"Duty Type?"}
    T -->|"LATE_SITTING"| L1{"Working Day AND NOT Closing Day?"}
    L1 -->|"Yes"| LOK["Allow: ৳300 (৳100 + ৳200)"]
    L1 -->|"No"| LNO["Reject: late_sitting_on_holiday / closing_day"]

    T -->|"HOLIDAY"| H1{"Weekend or Public Holiday?"}
    H1 -->|"Yes"| HOK["Allow: ৳500 (৳250 + ৳250)"]
    H1 -->|"No"| HNO["Reject: holiday_duty_on_working_day"]

    T -->|"NIGHT_SHIFT"| N1{"No Leave Overlap & No LS Conflict?"}
    N1 -->|"Yes"| NOK["Allow: ৳1,000 (৳600 + ৳400)"]
    N1 -->|"No"| NNO["Reject: 409 Conflict"]
```

#### ৬.৩৬ Decision Table (তারিখের ধরন × ডিউটি ক্যাটাগরি ও রোল ম্যাট্রিক্স)

| তারিখের ধরন | `LATE_SITTING` (৳300) | `HOLIDAY` (৳500) | `NIGHT_SHIFT` (৳1,000) | মন্তব্য |
| :--- | :---: | :---: | :---: | :--- |
| **সাধারণ কর্মদিবস** (যেমন `২৯ ডিসেম্বর ২০২৬`) | ✅ অনুমোদিত | ❌ নিষিদ্ধ | ✅ অনুমোদিত | একই দিনে LS ও NS একসাথে নয় |
| **ক্লোজিং দিবস (৩০ জুন / ৩০ ডিসেম্বর কর্মদিবস)** | ❌ নিষিদ্ধ | ❌ নিষিদ্ধ | ✅ অনুমোদিত | কেবল ওই ৩০ তারিখে LS বন্ধ; আগের দিন খোলা |
| **৩০ তারিখ ছুটি হলে ঠিক আগের কর্মদিবস** (যেমন `২৮ ডিসেম্বর ২০২৮`) | ❌ নিষিদ্ধ | ❌ নিষিদ্ধ | ✅ অনুমোদিত | কার্যকর ক্লোজিং দিবস হিসেবে গণ্য |
| **সাপ্তাহিক বা সরকারি ছুটি** (শুক্র/শনি/গেজেটেড) | ❌ নিষিদ্ধ | ✅ অনুমোদিত | ✅ অনুমোদিত | ওভাররাইড `isWorkingDay=true` হলে কর্মদিবস |

#### ৬.৩৭ Mind Map (পোর্টাল ডোমেইন আর্কিটেকচার)
```mermaid
mindmap
  root((JB Automation Portal))
    Directory & RBAC
      Cells
      Employees - EN & BN Seniority
      Executives
      Users - ADMIN, USER, EMPLOYEE
    Duty & Billing
      Roster Assignment
      Closing Day Guard
      Office Orders
      ৳7,500 Budget Splitter
      Consolidated Reports
    Leave & Bills
      C/L & O/L Applications
      Sandwich Rule & Calendar
      Lunch Bill - ৳400 per day
      Closing Bill - ৳2,000
      Training, Hardware & TAZ
    Docs & Security
      Offline PDFjs & DOCX
      NextAuth & LoginAttempt
      Proxy Rate Limit & CSP
      AuditLog, Trash & AES Backup
```

#### ৬.৩৮ Fishbone (Ishikawa) Diagram — ডুপ্লিকেট বা অননুমোদিত বিল প্রতিরোধ কাঠামো
```mermaid
flowchart LR
    C1["UI Controls: Calendar Disable + Submit Lock + Multi-Tab Lock"] --> Main["প্রতিরোধ: ডুপ্লিকেট / ভুল / অননুমোদিত বিল"]
    C2["API Gate: Zod Validation + check-conflicts + Cell-Scope Auth"] --> Main
    C3["Business Rules: Closing Day + Holiday Check + ৳7,500 Split"] --> Main
    C4["Database Integrity: Batch Dedupe + DB Indexes + Tx Isolation"] --> Main
```

#### ৬.৩৯ Fault Tree Analysis (FTA) — সিস্টেম ডাউন বা ডেটা ক্ষতির ঝুঁকি ও সুরক্ষা
```mermaid
flowchart TD
    Top["Top Event: Portal Outage (502) or Data Loss"] --> OR1{"OR Gate"}
    OR1 --> NodeCrash["Node/PM2 Heap Crash (>1G)"]
    OR1 --> AuthAttack["Brute-Force / Rate Abuse"]
    OR1 --> AccidentalDel["Accidental Record Deletion / Bad Schema Push"]

    NodeCrash --> Mit1["Mitigation: PM2 autorestart + max_memory_restart 1G"]
    AuthAttack --> Mit2["Mitigation: LoginAttempt 15m DB Lock + Proxy Token Bucket"]
    AccidentalDel --> Mit3["Mitigation: Soft-Delete Trash Table + pg_dump + AES Backup"]
```

---

### ৭. প্রজেক্ট ম্যানেজমেন্ট ডায়াগ্রাম (৫টির মধ্যে ৪টি রিল্যাটেড, ১টি প্রযোজ্য নয়)

#### ৭.৪০ Gantt Chart (`CHANGELOG.md` ও রিলিজ মাইলস্টোন ভিত্তিক)
```mermaid
gantt
    title JB Automation Portal Release & Enhancement Roadmap
    dateFormat  YYYY-MM-DD
    section v0.1.0 Foundation
    Roster, ৳7,500 Splitter & DOCX/PDF       :done, v1, 2026-08-01, 2026-08-24
    section v0.2.0 Security & Ops
    RBAC Audit, Generic Errors & Lockout     :done, v2, 2026-09-01, 2026-10-26
    section Dec 2026 Feature & Hardening
    Stack Upgrades & 19-Table Sync           :done, v3, 2026-12-10, 2026-12-29
    Training Bill, Bilingual Seniority & Closing Day Guard :done, v4, 2026-12-29, 2026-12-30
```

#### ৭.৪১ PERT Chart (Dependency Network)
```mermaid
flowchart LR
    A["1. Schema & Migrations (19 Tables)"] --> B["2. Core Services & Calculators"]
    B --> C["3. App Pages, Bilingual UI & DOCX/PDF"]
    B --> D["4. Proxy Security, LoginLockout & RBAC Audit"]
    C & D --> E["5. Vitest (538 Tests) + Playwright (11 Specs) + Build Verify"]
    E --> F["6. RHEL PM2 + Nginx Production Deploy"]
```

#### ৭.৪২ Kanban Board (বর্তমান অপারেশনাল ও ডেভেলপমেন্ট বোর্ড)

| ✅ সম্পন্ন (Done) | 🔄 চলমান পর্যবেক্ষণ (Observability / CI) | 📌 আসন্ন পরিকল্পনা (Planned Next) |
| :--- | :--- | :--- |
| ২৩টি পেজ, ৫০টি API রুট ফাইল, ১৯টি DB টেবিল | GitHub Actions CI (`typecheck`, `lint`, `test`, `build`) | `RBAC_MODE=audit` লগ পর্যালোচনা শেষে ধাপে ধাপে এনফোর্স |
| ব্যাংক ক্লোজিং দিবস গার্ড ও সিনিয়রিটি ফিক্স | `would-deny` RBAC অডিট লগ মনিটরিং | ভবিষ্যৎ বছরের সরকারি ছুটি ইমপোর্ট UI (ঐচ্ছিক) |
| ট্রেইনিং বিল, হার্ডওয়্যার, TAZ, লাঞ্চ, ক্লোজিং বিল | এনক্রিপ্টেড ব্যাকআপ ও `pg_dump` রোটেশন | অফসাইট অটোমেটেড ব্যাকআপ সিঙ্ক (RHEL স্ক্রিপ্ট) |

#### ৭.৪৩ Burndown Chart
> ⚠️ **প্রযোজ্য নয় (Not Applicable):** এই প্রজেক্টটি নির্দিষ্ট Agile স্টোরি-পয়েন্ট স্প্রিন্ট ট্র্যাকিংয়ের পরিবর্তে ডিপার্টমেন্টাল চাহিদা ও প্রোডাকশন রিলিজ মাইলস্টোন (`CHANGELOG.md`) অনুযায়ী ইটারেটিভলি নির্মিত হয়েছে, তাই কৃত্রিম স্প্রিন্ট বার্নডাউন সংখ্যা দেখানো হয়নি।

#### ৭.৪৪ WBS (Work Breakdown Structure)
```mermaid
flowchart TD
    WBS["JB Automation Portal (WBS)"] --> W1["1. Frontend & UX (23 Pages, BN/EN, Multi-Tab Lock, Print/DOCX)"]
    WBS --> W2["2. Backend APIs & Engines (50 API Routes, 7 Services, 6 Calculators)"]
    WBS --> W3["3. Data & Storage (19 Drizzle Tables, 11 Migrations, Local PDFjs/Uploads)"]
    WBS --> W4["4. Security & Compliance (NextAuth, Proxy Rate Limit, LoginAttempt, AES Backup)"]
    WBS --> W5["5. QA, Docs & RHEL Ops (45+1 Suites, 5 E2E Specs, PM2, Nginx, README)"]
```

---

<div align="center">

Developed for **Janata Bank PLC — Online Banking Department** · **JB Automation Portal**

</div>
