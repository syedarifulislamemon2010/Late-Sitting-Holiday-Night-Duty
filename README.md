<div align="center">

<img src="public/janata-bank-logo-automation.svg" alt="JB Automation Portal Logo" width="88" height="88" />

# 🏛️ JB Automation Portal
### **জনতা ব্যাংক পিএলসি. (Janata Bank PLC) — Online Banking Department**
#### **Complete Technical Architecture, Red Hat Linux (RHEL) Server Guide, Operations Runbook & User Manual**

[![Next.js](https://img.shields.io/badge/Next.js-16.5.1-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3.1-61DAFB?style=for-the-badge&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0.2-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3.5-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-0.45.4-C5F74F?style=for-the-badge&logo=drizzle)](https://orm.drizzle.team/)
[![Vitest](https://img.shields.io/badge/Vitest-5.1.2-6E9F18?style=for-the-badge&logo=vitest)](https://vitest.dev/)

---

**JB Automation Portal** হলো জনতা ব্যাংক পিএলসি.-এর **অনলাইন ব্যাংকিং ডিপার্টমেন্ট (Online Banking Department)**-এর জন্য নির্মিত একটি পূর্ণাঙ্গ এন্টারপ্রাইজ অফিস অটোমেশন, ডিউটি রোস্টার, ভাতা বিলিং, ছুটি ব্যবস্থাপনা ও ডকুমেন্ট জেনারেশন পোর্টাল।

এটির মাধ্যমে **Late Sitting, Holiday Duty, Night Duty** অফিস অর্ডার ও বিল মেমো (`৳7,500` অটো-স্প্লিটার সহ), **দুই স্তরের ছুটির আবেদন (`C/L` ও `O/L`)**, **Lunch Bill**, **Closing Bill**, **TAZ Committee Form**, **Hardware Requisition**, **অফলাইন PDF প্রিভিউ ও লাইভ `.docx` এক্সপোর্ট**, এবং **টার্গেটেড নোটিফিকেশন** সম্পূর্ণ স্বয়ংক্রিয়ভাবে পরিচালিত হয়।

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

---

## ✨ ১. সিস্টেমের মূল ফিচারসমূহ (Core Features)

- **অটোমেটিক অর্ডার ও বিল জেনারেটর (`/roster`, `/billing`)**:
  - Late Sitting, Holiday Duty ও Night Duty-এর রোস্টার এন্ট্রি, ডুপ্লিকেট/কনফ্লিক্ট ডিটেকশন (১-ক্লিক ওভাররাইট বা কনফ্লিক্ট রো-তে জাম্প) এবং অফিস অর্ডার/বিল মেমো তৈরি।
  - সরকারি ও সাপ্তাহিক ছুটির ক্যালেন্ডারের সাথে সমন্বয় করে প্রকৃত কর্মদিবস হিসাব।
  - ঐচ্ছিকভাবে Gemini AI (`GEMINI_API_KEY`) ব্যবহার করে রোস্টার/কর্মকর্তার ইমেজ থেকে ডেটা পার্সিং।
- **দুই ধরণের ছুটির আবেদন সিস্টেম (`/leave`)**:
  - **নৈমিত্তিক ছুটি (`C/L`)**: নৈমিত্তিক ছুটি (`CASUAL`), ঘটনাত্তোর ছুটি (`POST_FACTO`) এবং কর্মস্থল ত্যাগের অনুমতিসহ নৈমিত্তিক ছুটি (`STATION_LEAVE`)।
  - **সাধারণ ছুটি (`O/L`)**: সাধারণ ছুটি (`ORDINARY`), ঘটনাত্তোর সাধারণ ছুটি (`ORDINARY_POST_FACTO`) এবং কর্মস্থল ত্যাগের অনুমতিসহ সাধারণ ছুটি (`ORDINARY_STATION_LEAVE`)।
  - **কোটা প্রম্পট গার্ড**: `সাধারণ ছুটি (O/L)` সিলেক্ট করলে ২০/২০ নৈমিত্তিক ছুটির কোটা শেষ হয়েছে কি না তা ওয়ার্নিং ডায়ালগের মাধ্যমে নিশ্চিত করা হয়; "হ্যাঁ, কিছুই অবশিষ্ট নেই" নিশ্চিত করলেই কেবল `O/L` অপশন ও সাধারণ ছুটির বিষয়বস্তু সক্রিয় হয়।
- **লাঞ্চ বিল ও ক্লোজিং বিল (`/lunch-bill`, `/closing-bill`)**:
  - সেলের সক্রিয় কর্মদিবস ও কর্মকর্তাদের উপস্থিতি/ছুটির দিন অনুযায়ী স্বয়ংক্রিয় লাঞ্চ বিল (`৳400/দিন`) এবং অর্ধ-বার্ষিক/বার্ষিক ক্লোজিং বিল (`৳2,000`) প্রস্তুত।
- **হার্ডওয়্যার রিকুইজিশন ও TAZ কমিটি ফরম (`/hardware-requisition`, `/taz-committee-form`)**:
  - একক বা একাধিক কর্মকর্তার জন্য হার্ডওয়্যার (যেমন UPS মেরামত / নতুন সরবরাহ) রিকুইজিশন এবং সফটওয়্যার রিলিজ/পরিবর্তনের জন্য পূর্ণাঙ্গ TAZ কমিটি ফরম জেনারেশন।
- **লাইভ ইন-ব্রাউজার এডিটিং (`contentEditable`) ও `.docx` / অফলাইন PDF এক্সপোর্ট**:
  - প্রতিটি জেনারেটেড লেটার/মেমো/ফরম সরাসরি ব্রাউজার প্রিভিউতে ক্লিক করে এডিট করা যায় এবং প্রিন্ট, PDF বা Microsoft Word (`.docx`) হিসেবে ডাউনলোড করা যায়।
  - **১০০% অফলাইন PDF ভিউয়ার (`/documents`, `/documents/preview`)**: ইন্টারনেট বা বাইরের CDN ছাড়াই লোকাল `public/vendor/pdfjs/` ও ব্রাউজার নেটিভ ভিউয়ারের মাধ্যমে PDF/ইমেজ প্রিভিউ।
- **কর্মকর্তা, নির্বাহী ও সেল ডিরেক্টরি (`/employees`, `/executive`, `/cells`, `/users`)**:
  - সিনিয়রিটি ও সেল অনুযায়ী কর্মকর্তাদের তালিকা, বাংলা ও ইংরেজি নাম/পদবি (`nameEn`, `designationEn`), একই নাম বা ব্যাংক আইডি থাকলে ডুপ্লিকেট প্রতিরোধ গার্ড এবং ৩ স্তরের রোল (`ADMIN`, `USER`, `EMPLOYEE`)।
- **অন্যান্য প্রিমিয়াম সুবিধা**:
  - **Spotlight Search (`Ctrl + K` / `Cmd + K`)**: যেকোনো কর্মকর্তা, ব্যাংক আইডি, সেল বা পেজে তাৎক্ষণিক নেভিগেশন।
  - **বাংলা ⇄ ইংরেজি (`BN | EN`) টগল ও 0ms ডার্ক/লাইট থিম**: সম্পূর্ণ ইন্টারফেস রিয়েল-টাইমে ভাষা ও থিম পরিবর্তন।
  - **রিসাইকেল বিন (`/trash`), অডিট লগ (`/audit`) ও ব্যাকআপ/রিস্টোর (`/backup`)**: সফট-ডিলিট রিকভারি, বিস্তারিত অডিট ট্রেইল এবং AES-256-GCM এনক্রিপ্টেড ব্যাকআপ + `/api/backup/cron` সাপোর্ট (raw JSON ডাম্প ব্লক করা)।
  - **PWA সাপোর্ট**: `src/app/manifest.ts` (`/manifest.webmanifest`), `public/manifest.json` এবং `public/sw.js` দিয়ে ডেস্কটপ/মোবাইলে অ্যাপ হিসেবে ইনস্টলযোগ্য।

---

## 🧠 ২. বিজনেস লজিক ও ক্যালকুলেশন ইঞ্জিন

| নিয়ম / ইঞ্জিন | উৎস ফাইল | কার্যকর হিসাব ও আচরণ |
| :--- | :--- | :--- |
| **Late Sitting ভাতা** | `src/constants/billing.ts` | মোট **৳300** (আপ্যায়ন `৳100` + যাতায়াত `৳200`) |
| **Holiday Duty ভাতা** | `src/constants/billing.ts` | মোট **৳500** (দুপুরের খাবার `৳250` + যাতায়াত `৳250`) |
| **Night Shift ভাতা** | `src/constants/billing.ts` | মোট **৳1,000** (রাতের খাবার `৳600` + যাতায়াত `৳400`) |
| **Lunch Bill ও Closing Bill** | `src/constants/billing.ts` | লাঞ্চ বিল **৳400/দিন**, ক্লোজিং বিল **৳2,000**, রেভিনিউ স্ট্যাম্প **৳15** |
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
1. **লগইন ও প্রোফাইল**: ব্যাংক আইডি (যেমন `026799`) ও পাসওয়ার্ড দিয়ে লগইন করুন। পাসওয়ার্ড ভুলে গেলে **"পাসওয়ার্ড ভুলে গেছেন?"** ব্যবহার করে ব্যাংক আইডি ও নিবন্ধিত মোবাইল নম্বরে ৬ সংখ্যার **JB Automation Portal OTP** (`৫` মিনিট মেয়াদ) নিয়ে রিসেট করা যায়।
2. **সেল ও ইউজার তৈরি**:
   - **সেলসমূহ (`/cells`)**: নতুন সেল তৈরি বা সম্পাদনা করুন।
   - **ইউজার ম্যানেজমেন্ট (`/users`)**: অপারেটরদের জন্য `USER`, কর্মকর্তাদের জন্য `EMPLOYEE`, বা প্রশাসনিক কাজের জন্য `ADMIN` রোল ও নির্ধারিত সেল বরাদ্দ করুন।
3. **কর্মকর্তা ও নির্বাহী তালিকা (`/employees`, `/executive`)**: কর্মকর্তার বাংলা ও ইংরেজি নাম/পদবি, ব্যাংক আইডি, ফাইল নম্বর ও মোবাইল সংরক্ষণ করুন। ডুপ্লিকেট নাম বা ব্যাংক আইডি দিলে সিস্টেম তা স্বয়ংক্রিয়ভাবে ব্লক করবে।
4. **ডকুমেন্ট ভিজিবিলিটি ও রিসাইকেল বিন (`/documents`, `/trash`)**: ম্যানুয়াল আপলোড করা নথিপত্র সাধারণ ইউজারদের জন্য উন্মুক্ত (`isVisibleToUsers`) করতে পারেন এবং ভুলবশত ডিলিট হওয়া ডিউটি/কর্মকর্তা/অর্ডার `/trash` থেকে রিস্টোর করতে পারেন।
5. **ব্যাকআপ ও অডিট লগ (`/backup`, `/audit`)**: সিস্টেমের সমস্ত CRUD ও লগইন অ্যাক্টিভিটি পর্যবেক্ষণ করুন এবং যেকোনো সময় পূর্ণ ডেটাবেস ব্যাকআপ ডাউনলোড বা রিস্টোর করুন।

### খ. সেল অপারেটর (`USER`) গাইড
1. **ডিউটি রোস্টার ও অফিস আদেশ (`/roster`)**:
   - সেল ও ডিউটির ধরণ (`Late Sitting`, `Holiday`, `Night Duty`) নির্বাচন করে তারিখ ও কর্মকর্তাদের সিলেক্ট করুন।
   - পূর্বে এন্ট্রি থাকলে **Conflict Resolution Dialog** আসবে — সেখান থেকে আগের এন্ট্রি ওভাররাইট করতে বা সরাসরি তালিকা দেখতে পারবেন।
   - একাধিক সারি সিলেক্ট করে একবারে বাল্ক ডিলিট করা যায়।
2. **বিলিং ও মেমো তৈরি (`/billing`)**: মাস ও ক্যাটাগরি অনুযায়ী মেমো জেনারেট করুন। `৳7,500`-এর বেশি হলে সিস্টেম স্বয়ংক্রিয়ভাবে ভাগ করে দেবে। প্রিভিউতে যেকোনো লাইনে ক্লিক করে সরাসরি এডিট করে প্রিন্ট বা `.docx` ডাউনলোড করুন।
3. **লাঞ্চ ও ক্লোজিং বিল (`/lunch-bill`, `/closing-bill`)**: মাস সিলেক্ট করলে সিস্টেম ওই মাসের কর্মদিবস ও কর্মকর্তাদের ছুটির দিন বাদ দিয়ে হিসাব দেখাবে; প্রিভিউ এডিট করে `.docx`/প্রিন্ট নেওয়া যাবে।
4. **হার্ডওয়্যার রিকুইজিশন ও TAZ ফরম (`/hardware-requisition`, `/taz-committee-form`)**: প্রয়োজনীয় আইটেম ও কর্মকর্তার তথ্য দিয়ে ফরম সেভ ও এক্সপোর্ট করুন।

### গ. কর্মকর্তা / সেলফ-সার্ভিস (`EMPLOYEE`) গাইড
1. **আমার পোর্টাল (`/my-portal`)**: ব্যক্তিগত ডিউটি হিস্ট্রি, সম্মানী বিবরণী এবং ছুটির ব্যালেন্স দেখুন।
2. **ছুটির আবেদন (`/leave`)**:
   - **ধাপ ১**: `ছুটির ধরণ` থেকে **নৈমিত্তিক ছুটি (C/L)** অথবা **সাধারণ ছুটি (O/L)** বেছে নিন। (`O/L` বেছে নিলে ২০/২০ নৈমিত্তিক ছুটি শেষ কি না তা প্রম্পটে নিশ্চিত করতে হবে)।
   - **ধাপ ২**: সাব-টাইপ (`Casual`/`Ordinary`, `Post-facto`, `Station Leave`), শুরু ও শেষের তারিখ এবং দায়িত্ব পালনকারী কাভারিং অফিসার সিলেক্ট করুন।
   - **ধাপ ৩**: প্রিভিউতে আবেদনপত্র যাচাই (প্রয়োজনে সরাসরি এডিট) করে প্রিন্ট বা `.docx` ডাউনলোড করুন এবং সংরক্ষণ করুন।

---

## 🏛️ ৫. সিস্টেম আর্কিটেকচার ও টেক স্ট্যাক

```mermaid
graph TD
    Client["Next.js 16 + React 19 UI (Tailwind CSS 4, next-themes, BN/EN)"] --> Proxy["src/proxy.ts (NextAuth JWT Gate + Token-Bucket Rate Limiter + Security Headers)"]
    Proxy --> API["App Router API Routes (src/app/api/* — 49 route files / 77 HTTP handlers)"]
    API --> RBAC["RBAC Audit Layer (src/permissions/rbac.ts & rbac-audit.ts)"]
    API --> Domain["Services & Engines (Billing Splitter, Leave Calculator, Notifications, DOCX/ExcelJS)"]
    Domain --> Drizzle["Drizzle ORM (src/db/schema.ts)"]
    Drizzle --> Postgres[("PostgreSQL Database")]
```

| স্তর | প্রযুক্তি ও ভার্সন (`package.json`) | বিবরণ |
| :--- | :--- | :--- |
| **ফ্রেমওয়ার্ক** | Next.js `16.5.1` | App Router, Webpack প্রোডাকশন বিল্ড (`--webpack`), `src/proxy.ts` |
| **ফ্রন্টএন্ড ও UI** | React `19.3.1`, Tailwind CSS `4.3.5`, `lucide-react` `1.91.0`, `recharts` `3.11.3` | রেসপনসিভ UI, `Inter` + বাংলা ফন্ট (`Kalpurush`, `Noto Sans Bengali`), `next-themes` |
| **টাইপ সেফটি** | TypeScript `7.0.2` (`@typescript/typescript6` `6.0.2`) | `tsc --noEmit` দ্বারা কম্পাইল-টাইম টাইপ ভ্যালিডেশন |
| **অথেনটিকেশন** | `next-auth` `4.24.15`, `bcryptjs` `3.0.3` | ক্রেডেনশিয়াল লগইন, ৮ ঘণ্টা JWT সেশন, ১৫ মিনিট আইডল টাইমআউট, প্লেইনটেক্সট-টু-বিক্রিপ্ট লেজি মাইগ্রেশন |
| **ডাটাবেস ও ORM** | PostgreSQL, Drizzle ORM `0.45.4`, `postgres` `4.3.0`, `drizzle-kit` `0.31.11` | ১৭টি রিলেশনাল টেবিল এবং কম্পোজিট ইনডেক্স |
| **ডকুমেন্ট ও অ্যানালিটিক্স** | `docx` `9.16.2`, `exceljs` `4.4.0`, `@google/generative-ai` `0.24.1` | Word/Excel এক্সপোর্ট এবং ঐচ্ছিক AI ইমেজ পার্সিং |
| **নিরাপত্তা** | `zod` `4.6.7`, `isomorphic-dompurify` `4.10.0` | ইনপুট স্কিমা ভ্যালিডেশন ও HTML স্যানিটাইজেশন |
| **টেস্টিং** | Vitest `5.1.2`, Playwright `1.66.0`, ESLint `10.17.0`, Vite `8.4.2` | ইউনিট, নিরাপত্তা ও কন্ট্রাক্ট টেস্ট + `tests/e2e/` স্পেক (মোট সংখ্যা ও বিস্তারিত সেকশন ১৫-তে) |
| **রানটাইম** | Node.js `>= 26` | `./polyfill.js` প্রিলোডসহ সার্ভার এক্সিকিউশন |

---

## 💾 ৬. ডাটাবেস স্কিমা (`src/db/schema.ts`)

| টেবিল (`pgTable`) | মূল কাজ |
| :--- | :--- |
| `Cell` | ডিপার্টমেন্টের সেল/ইউনিটসমূহ |
| `User` | সিস্টেম অ্যাকাউন্ট (`ADMIN`, `USER`, `EMPLOYEE`), বিক্রিপ্ট পাসওয়ার্ড হ্যাশ ও সেল ডিউটি |
| `_UserCells` | `User` ও `Cell`-এর Many-to-Many সম্পর্ক |
| `Employee` | কর্মকর্তাদের ডিরেক্টরি (`name`, `nameEn`, `designation`, `designationEn`, `bankId`, `fileNo`, `mobile`, `cellId`, `userId`) |
| `Duty` | ডিউটি রেকর্ড (`LATE_SITTING`, `HOLIDAY`, `NIGHT_SHIFT`, `allowance1`, `allowance2`, `totalBill`, `orderRef`) |
| `OfficeOrder` | ইস্যুকৃত অফিস অর্ডার ও বিল মেমো (`orderRef`, `dutiesJson`, `contentJson`, `status`) |
| `Holiday` | সরকারি ছুটি এবং ওয়ার্কিং-ডে ওভাররাইড (`date`, `name`, `isWorkingDay`) |
| `Executive` | শীর্ষ নির্বাহী কর্মকর্তাদের প্যানেল (GM, DGM, AGM) |
| `LeaveApplication` | `C/L` ও `O/L` ছুটির আবেদন, ব্যালেন্স ট্র্যাকিং ও কাভারিং অফিসার |
| `LunchBill` | মাসভিত্তিক সেলের লাঞ্চ বিল শিট (`month`, `cellId`, `workingDays`, `recordsJson`) |
| `Document` ও `ManualDocument` | জেনারেটেড এবং ম্যানুয়ালি আপলোডকৃত পিডিএফ/ডকুমেন্ট ও পাবলিক ভিজিবিলিটি |
| `Trash` | রিসাইকেল বিনে থাকা সফট-ডিলিটেড রেকর্ড |
| `AuditLog` | সিস্টেমের সমস্ত লগইন ও CRUD অ্যাক্টিভিটির IP ও ব্রাউজারসহ অডিট রেকর্ড |
| `HardwareRequisition` & `HardwareRequisitionItem` | হার্ডওয়্যার চাহিদাপত্র ও আইটেমভিত্তিক তালিকা |
| `TazCommitteeForm` | TAZ কমিটির ডেপ্লয়মেন্ট/পরিবর্তন অনুমোদন ফরম |

---

## 🌐 ৭. পেজ রাউট এবং API এন্ডপয়েন্টসমূহ

- **UI পেজ (`src/app/`, মোট ২২টি পেজ রুট)**: `/`, `/login`, `/dashboard`, `/analytics`, `/cells`, `/employees`, `/executive`, `/roster`, `/billing`, `/lunch-bill`, `/closing-bill`, `/leave`, `/hardware-requisition`, `/taz-committee-form`, `/documents`, `/documents/preview`, `/my-portal`, `/users`, `/audit`, `/backup`, `/trash`, `/help`।
- **API রুট গ্রুপ (`src/app/api/`, মোট ৪৯টি ফাইল ও ৭৭টি HTTP হ্যান্ডলার)**:
  - `/api/auth/*` (লগইন ও OTP পাসওয়ার্ড রিসেট)
  - `/api/employees*`, `/api/cells*`, `/api/executives*`, `/api/users*`
  - `/api/duties*`, `/api/office-orders*`, `/api/holidays`
  - `/api/leaves*`, `/api/lunch-bills*`, `/api/documents*`, `/api/manual-documents*`
  - `/api/hardware-requisitions*`, `/api/taz-committee-forms*`
  - `/api/analytics`, `/api/my-portal`, `/api/notifications`, `/api/profile`, `/api/search`
  - `/api/audit`, `/api/backup*`, `/api/trash`, `/api/health`, `/api/ping`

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
SMS_API_HOST=your_sms_gateway_host                  # ইন্ট্রানেট SMS গেটওয়ের হোস্ট
SMS_API_PORT=your_sms_gateway_port                  # ইন্ট্রানেট SMS গেটওয়ের পোর্ট
SMS_API_PATH=your_sms_gateway_path                  # SMS সেন্ড API এন্ডপয়েন্ট পাথ
SMS_API_AUTH="Basic your_base64_credentials_here"   # SMS গেটওয়ে Basic Auth টোকেন
```

**SMS গেটওয়ে ভেরিয়েবল পরিচিতি ও জরুরি নোট (`.env.example` ও `src/lib/sms.ts`):**
- `SMS_API_HOST`: ইন্ট্রানেট SMS গেটওয়ে সার্ভারের হোস্ট/ঠিকানা নির্ধারণ করে (পাসওয়ার্ড রিসেট OTP পাঠানোর জন্য ব্যবহৃত হয়)।
- `SMS_API_PORT`: ইন্ট্রানেট SMS গেটওয়ের HTTP পোর্ট নম্বর।
- `SMS_API_PATH`: SMS গেটওয়েতে মেসেজ পাঠানোর API রুট পাথ।
- `SMS_API_AUTH`: SMS গেটওয়ে অথেনটিকেশন হেডার — মান দেওয়ার সময় অবশ্যই `"Basic "` prefixসহ (Basic Auth ফরম্যাটে) বসাতে হবে।
- `.env` ফাইলে যেকোনো পরিবর্তন করার পর নতুন পরিবেশ ভেরিয়েবল লোড হতে অবশ্যই `pm2 reload office-work --update-env` (অথবা `pm2 restart office-work --update-env`) চালিয়ে PM2 প্রসেস রিলোড/রিস্টার্ট করতে হবে।
- **বর্তমান কোডের আচরণ (`src/lib/sms.ts`)**: বর্তমান কোডে এই ভেরিয়েবলগুলো সেট করা না থাকলেও কোডে থাকা built-in fallback মান ব্যবহার করে OTP SMS পাঠানো অব্যাহত থাকে (অর্থাৎ বর্তমানে এটি fail-closed নয়); `.env`-এ মান সেট করলে সেটি fallback-কে override করে।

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

# Node.js >= 26 ইনস্টল (nvm অথবা NodeSource ব্যবহার করে):
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
source ~/.bashrc
nvm install 26
node -v

# গ্লোবাল PM2 ইনস্টল:
npm install -g pm2
```

#### ২. PostgreSQL সেটআপ ও ডাটাবেস তৈরি
```bash
# PostgreSQL ইনিশিয়ালাইজ ও চালু করা (যদি ইতিমধ্যে না করা থাকে):
sudo postgresql-setup --initdb
sudo systemctl enable --now postgresql

# ডাটাবেস ও ইউজার তৈরি:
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
এই রিপোজিটরির `ecosystem.config.cjs` অনুযায়ী প্রসেসের নাম **`office-work`**, `exec_mode: 'fork'` ও `instances: 1` (ইন-মেমোরি ব্রুট-ফোর্স লকআউট অখণ্ড রাখতে সিঙ্গেল ইনস্ট্যান্স জরুরি), পোর্ট `3000`, হোস্টনেম `127.0.0.1`, এবং মেমোরি লিমিট `1G`।
```bash
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup systemd
# উপরোক্ত কমান্ড যে sudo কমান্ড আউটপুট দেবে তা কপি করে রান করুন
```

#### ৫. Nginx রিভার্স প্রক্সি ও RHEL SELinux / ফায়ারওয়াল সেটআপ
প্রোজেক্টের `nginx.conf`-এ `/lhn` সাব-পাথ প্রক্সির উদাহরণ থাকলেও `next.config.ts`-এ `basePath` নির্ধারিত না থাকায় মূল `/` লোকেশন থেকেই অ্যাপটি `http://127.0.0.1:3000`-এ প্রক্সি করুন (সাব-পাথ ব্যবহার করলে উভয় কনফিগ সমন্বয় করতে হবে):
```bash
# RHEL-এ SELinux যেন Nginx-কে পোর্ট 3000-এ কানেক্ট করতে দেয়:
sudo setsebool -P httpd_can_network_connect 1

# ফায়ারওয়াল পোর্ট ওপেন (HTTP/HTTPS):
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload

# Nginx কনফিগ টেস্ট ও রিলোড:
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
*প্রত্যাশিত আউটপুট*: `HTTP/1.1 200 OK` এবং PM2 স্ট্যাটাস `online`। এরপর ব্রাউজারে `/login`, `/roster`, `/leave` এবং `/billing` চেক করুন।

---

## 🔄 ১০. প্রোডাকশন ডাটাবেস মাইগ্রেশন ও ডুপ্লিকেট রেজোলিউশন পলিসি

> [!CAUTION]
> প্রোডাকশন ডাটাবেসে সরাসরি অযাচাইকৃত `drizzle-kit push` চালানো ঝুঁকিপূর্ণ কারণ এটি কলাম ড্রপ বা টাইপ পরিবর্তনের আগে রোলব্যাক স্ক্রিপ্ট তৈরি করে না। যেকোনো স্কিমা পরিবর্তন আগে লোকাল বা স্টেজিংয়ে যাচাই করুন।

### ধাপ ১: মাইগ্রেশন তৈরি ও স্টেজিং ড্রাই-রান
```bash
# ১. টাইপস্ক্রিপ্ট যাচাই ও SQL মাইগ্রেশন জেনারেট (লোকাল মেশিনে):
npx tsc --noEmit
npx drizzle-kit generate

# ২. ডুপ্লিকেট রেকর্ড অডিট (ইউনিক ইনডেক্সের আগে ০ রো নিশ্চিত করা জরুরি):
psql "$DATABASE_URL" -f scripts/check-duplicates.sql
```

### ধাপ ২: ডুপ্লিকেট রেজোলিউশন পলিসি
- **Duty ডুপ্লিকেট (`employeeId`, `date`, `type`)**:
  - দুটি রেকর্ডের মধ্যে যেটির `orderRef` আছে সেটি রাখা হবে; উভয়টি বা কোনোটিরই `orderRef` না থাকলে সর্বশেষ রেকর্ড (`MAX(id)`) রেখে বাকিগুলো ট্র্যাশে পাঠানো হবে।
- **Employee `bankId` ডুপ্লিকেট**:
  - যে `Employee` রেকর্ডের সাথে `Duty` বা `LeaveApplication` ইতিহাস যুক্ত আছে সেটি সংরক্ষণ করে অব্যবহৃত ডুপ্লিকেট প্রোফাইল সরানো হবে।

### ধাপ ৩: প্রোডাকশনে নিরাপদ কনকারেন্ট ইনডেক্স ও স্কিমা মাইগ্রেশন
প্রোডাকশন ব্যাকআপ নেওয়ার পর (`pg_dump`) `docs/migrations-proposed/`-এর স্ক্রিপ্টগুলো কনকারেন্টলি (টেবিল লক ছাড়া) চালানো যায়:
```bash
psql "$DATABASE_URL" -f docs/migrations-proposed/0001_duties_unique_index.sql
psql "$DATABASE_URL" -f docs/migrations-proposed/0002_employees_bankid_unique.sql
psql "$DATABASE_URL" -f docs/migrations-proposed/0003_duties_money_numeric_12_2.sql
psql "$DATABASE_URL" -f docs/migrations-proposed/0004_durable_login_lockout.sql
```
ইনডেক্স ভ্যালিডিটি যাচাই:
```sql
SELECT indexrelid::regclass, indisvalid
FROM pg_index
WHERE indexrelid::regclass::text IN ('idx_duties_employee_date_type_unique', 'idx_employee_bankid_unique');
```

---

## 💾 ১১. ব্যাকআপ, ডিজাস্টার রিকভারি (DR) ও রিস্টোর ড্রিল (`pg_dump`)

> [!IMPORTANT]
> অ্যাপ্লিকেশন লেভেলের JSON ডাম্পে Foreign Key অর্ডার, `Date` ফরম্যাট এবং PostgreSQL `serial` সিকোয়েন্স সিঙ্ক ভেঙে যাওয়ার ঝুঁকি থাকে। প্রোডাকশনে পূর্ণ রিকভারির জন্য সর্বদা নেটিভ **`pg_dump` / `pg_restore`** ব্যবহার করুন।

### ১. প্রোডাকশন ব্যাকআপ গ্রহণ
```bash
BACKUP_DIR="/var/backups/postgres"
sudo mkdir -p "$BACKUP_DIR"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/duty_portal_prod_${TIMESTAMP}.dump"

pg_dump "$DATABASE_URL" -Fc -v -f "$BACKUP_FILE"
ls -lh "$BACKUP_FILE"
```

### ২. রিস্টোর ড্রিল (প্রথমে Staging/Drill DB-তে, জরুরি প্রয়োজনে Production-এ)
```bash
# ১. স্কিমা রিসেট ও রিস্টোর:
psql "$TARGET_DATABASE_URL" -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
pg_restore -v --clean --no-acl --no-owner -d "$TARGET_DATABASE_URL" "$BACKUP_FILE"
```
**পোস্ট-রিস্টোর সিকোয়েন্স ও রেকর্ড যাচাই**:
```sql
SELECT 'Cell' AS tbl, COUNT(*) FROM "Cell"
UNION ALL SELECT 'Employee', COUNT(*) FROM "Employee"
UNION ALL SELECT 'Duty', COUNT(*) FROM "Duty"
UNION ALL SELECT 'OfficeOrder', COUNT(*) FROM "OfficeOrder";

SELECT setval(pg_get_serial_sequence('"Duty"', 'id'), COALESCE(MAX(id), 1)) FROM "Duty";
SELECT setval(pg_get_serial_sequence('"Employee"', 'id'), COALESCE(MAX(id), 1)) FROM "Employee";
```
এরপর `pm2 restart office-work` চালিয়ে অ্যাপ রিস্টার্ট করুন।

---

## ⏪ ১২. জরুরি রোলব্যাক পদ্ধতি (Emergency Rollback)

নতুন ডিপ্লয়মেন্টের পর বিল্ড ক্র্যাশ, লগইন সমস্যা বা গুরুতর বাগ দেখা দিলে সাথে সাথে পূর্ববর্তী স্টেবল কমিটে ফিরে যান:
```bash
cd ~/apps/Late-Sitting-Holiday-Night-Duty

# ১. শেষ ৫টি কমিট দেখে পূর্ববর্তী স্টেবল হ্যাশ নির্বাচন:
git log --oneline -n 5

# ২. স্টেবল কমিটে রিভার্ট/চেকআউট এবং পুনরায় বিল্ড ও রিলোড:
git checkout <PREVIOUS_STABLE_COMMIT_HASH>
npm install
npm run build
pm2 reload office-work

# ৩. হেলথ চেক:
curl -I http://127.0.0.1:3000/api/health
```
প্রয়োজনে ডাটাবেস ইউনিক ইনডেক্স বা `LoginAttempt` রোলব্যাক:
```sql
DROP INDEX CONCURRENTLY IF EXISTS "idx_duties_employee_date_type_unique";
DROP INDEX CONCURRENTLY IF EXISTS "idx_employee_bankid_unique";
DROP TABLE IF EXISTS "LoginAttempt" CASCADE;
```

---

## 🚨 ১৩. প্রোডাকশন ট্রাবলশুটিং ও ইনসিডেন্ট রেসপন্স

### ইনসিডেন্ট লেভেল
- **SEV-1 (Critical)**: পুরো পোর্টাল অচল, কেউ লগইন করতে পারছেন না বা PostgreSQL সংযোগ বিচ্ছিন্ন।
- **SEV-2 (Major)**: অফিস অর্ডার সেভ, বিল জেনারেটর বা প্রিন্ট প্রিভিউ কাজ করছে না।
- **SEV-3 (Minor)**: নন-ক্রিটিক্যাল পেজে UI অসঙ্গতি।

### দ্রুত ডায়াগনস্টিক কমান্ড (RHEL সার্ভার)
```bash
# ১. PM2 প্রসেস ও এরর লগ চেক:
pm2 list
pm2 describe office-work
pm2 logs office-work --lines 100 --err

# ২. PostgreSQL ও অ্যাপ হেলথ চেক:
sudo systemctl status postgresql
curl -s -i http://127.0.0.1:3000/api/health

# ৩. Nginx স্ট্যাটাস ও এরর লগ:
sudo systemctl status nginx
sudo tail -n 50 /var/log/nginx/error.log
```

### সাধারণ সমস্যা ও তাৎক্ষণিক সমাধান
1. **502 Bad Gateway (Nginx)**: Next.js প্রসেস পোর্ট `3000`-এ বন্ধ থাকলে হয়। সমাধান: `pm2 restart office-work`।
2. **উচ্চ মেমোরি ব্যবহার / স্লো রেসপন্স**: `ecosystem.config.cjs`-এ `max_memory_restart: '1G'` সেট আছে; তাৎক্ষণিক রিসেটের জন্য `pm2 reload office-work` চালান।
3. **জরুরি লগইন লকআউট রিসেট**: ব্রুট-ফোর্স লকআউট ১৫ মিনিট পর স্বয়ংক্রিয়ভাবে খোলে; জরুরি প্রয়োজনে মেমোরি লকআউট ক্যাশ ক্লিয়ার করতে `pm2 reload office-work` চালান।

---

## 🛡️ ১৪. সিকিউরিটি, CSP, সিক্রেট রোটেশন ও RBAC অডিটিং

### ১. নিরাপত্তা সুরক্ষা ও Content Security Policy (`src/proxy.ts`)
- **SQL Injection ও XSS**: Drizzle ORM প্যারামিটারাইজড কুয়েরি এবং React + `isomorphic-dompurify` HTML স্যানিটাইজেশন।
- **পাথ ট্র্যাভার্সাল ও রেট লিমিটিং**: আপলোড ডাউনলোডে `path.resolve`/`path.relative` বাউন্ডারি চেক এবং `src/proxy.ts`-এ টোকেন-বাকেট রেট লিমিটার।
- **CSP ও HSTS হেডার**: `src/proxy.ts`-এ `Content-Security-Policy`, `Content-Security-Policy-Report-Only` (স্ব-হোস্টেড `src/fonts/` ও `public/fonts/`-এর জন্য) ও `Strict-Transport-Security` সেট করা হয়। প্রোডাকশনে HTTPS/TLS টার্মিনেশন Nginx-এ সম্পন্ন হওয়া বাঞ্ছনীয়। যাচাই কমান্ড: `curl -I http://127.0.0.1:3000/`।

### ২. প্রোডাকশন সিক্রেট রোটেশন পদ্ধতি
নতুন সিক্রেট তৈরি করে `.env`-এ আপডেট করুন:
1. **`NEXTAUTH_SECRET`**: `openssl rand -base64 48` (রোটেশনের পর চলমান সব ইউজার সেশন লগআউট হবে)।
2. **`BACKUP_ENCRYPTION_KEY`**: `openssl rand -hex 32` (পুরোনো এনক্রিপ্টেড ব্যাকআপ ডিক্রিপ্ট করতে পূর্ববর্তী কী নিরাপদে সংরক্ষণ করুন)।
3. **`CRON_SECRET`**: `openssl rand -hex 32` (সিস্টেম `crontab` বা ব্যাকআপ কল স্ক্রিপ্টের Bearer টোকেনও একসাথে আপডেট করুন)।
4. **`DATABASE_URL`**: PostgreSQL-এ পাসওয়ার্ড বদলে (`ALTER USER jb_user WITH PASSWORD '...';`) `.env` আপডেট করুন।

আপডেটের পর পরিবেশ ভেরিয়েবলসহ প্রসেস রিলোড করুন:
```bash
pm2 reload office-work --update-env
pm2 logs office-work --lines 50
```

### ৩. RBAC অডিট লগ পর্যবেক্ষণ (`RBAC_MODE=audit`)
ডিফল্টভাবে পোর্টালে সব HTTP হ্যান্ডলার (সেকশন ৭-এ উল্লিখিত) অডিট মোডে ট্র্যাক হয় (রিকোয়েস্ট ব্লক না করে অনুমোদন লঙ্ঘন হলে `[RBAC AUDIT] would-deny` লগ লেখে):
```bash
# PM2 লগ থেকে would-deny সারসংক্ষেপ দেখা:
pm2 logs office-work --lines 200 | grep "\[RBAC AUDIT\] would-deny"
grep "\[RBAC AUDIT\] would-deny" ./logs/pm2*.log ~/.pm2/logs/office-work*.log 2>/dev/null | awk -F"would-deny " '{print $2}' | sort | uniq -c | sort -nr
```
নতুন কোনো API রুট যোগ করলে `src/permissions/rbac.ts` এবং `src/lib/rbac-audit.ts`-এ উক্ত রুটের পারমিশন ম্যাপিং যুক্ত করতে হবে।

---

## 🧪 ১৫. টেস্টিং ও ভেরিফিকেশন পাইপলাইন

```bash
# সম্পূর্ণ ভেরিফিকেশন একসাথে (typecheck + lint + সব Vitest টেস্ট + Next build):
npm run verify

# আলাদাভাবে চালানোর কমান্ডসমূহ:
npm run typecheck           # TypeScript কম্পাইলেশন যাচাই (tsc --noEmit)
npm run lint                # ESLint কোড কোয়ালিটি চেক
npm run test                # ৩৮টি স্যুইটে ৪৯১টি Vitest ইউনিট, নিরাপত্তা ও কন্ট্রাক্ট টেস্ট
npm run test:contract       # src/**/*.contract.test.ts প্যাটার্ন (বর্তমানে আলাদা ফাইল নেই; কন্ট্রাক্ট চেকগুলো npm run test-এ চলে)
npm run test:integration    # vitest.integration.config.ts (বর্তমানে *.integration.test.ts ফাইল নেই)
npm run build               # প্রোডাকশন বিল্ড
```

> **নোট**: `tests/e2e/` ডিরেক্টরিতে Playwright-এর ৫টি E2E ফ্লো স্পেক ফাইল (`billing-pdf.spec.ts`, `duty-assignment.spec.ts`, `employee-management.spec.ts`, `leave-application.spec.ts`, `login-dashboard.spec.ts`) হেল্পার ফাংশন হিসেবে রয়েছে; সেগুলোতে এখনো `test()` রেজিস্ট্রেশন ব্লক যুক্ত না থাকায় স্বয়ংক্রিয় রানারে চালানো হয় না।

---

<div align="center">

Developed for **Janata Bank PLC — Online Banking Department** · **JB Automation Portal**

</div>
