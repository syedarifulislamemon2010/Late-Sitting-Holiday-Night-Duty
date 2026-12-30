# 📐 JB Automation Portal — Visual Engineering & Architecture Atlas

> মূল প্রকল্প গাইড ও ইনস্টলেশনের জন্য দেখুন: [README.md](../README.md)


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
- **টাইপোগ্রাফি ও লেআউট**: UI (`Inter` + `Noto Sans Bengali`), প্রিন্ট ডকুমেন্ট (`Kalpurush` + `SolaimanLipi`, ২৪px হেডার -> ১৮px বিভাগ -> ১২px মূল বডি -> ১১px টেবিল সেল)। পূর্ণ বিবরণ [DESIGN_TOKENS.md](../DESIGN_TOKENS.md)-এ সংরক্ষিত।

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
