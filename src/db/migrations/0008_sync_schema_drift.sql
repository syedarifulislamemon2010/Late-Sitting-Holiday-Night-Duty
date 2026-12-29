CREATE TABLE "HardwareRequisitionItem" (
	"id" serial PRIMARY KEY NOT NULL,
	"requisitionId" integer NOT NULL,
	"serialNo" text NOT NULL,
	"officerUserId" integer,
	"officerNameSnapshot" text NOT NULL,
	"officerDesignationSnapshot" text NOT NULL,
	"hardwareLabel" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "HardwareRequisition" (
	"id" serial PRIMARY KEY NOT NULL,
	"requesterUserId" integer NOT NULL,
	"cellName" text NOT NULL,
	"hardwareType" text NOT NULL,
	"upsAction" text,
	"subjectLine" text NOT NULL,
	"requisitionDate" text NOT NULL,
	"mode" text NOT NULL,
	"status" text DEFAULT 'Submitted' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "LoginAttempt" (
	"id" serial PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"username" text NOT NULL,
	"ipAddress" text NOT NULL,
	"count" integer DEFAULT 1 NOT NULL,
	"lockedUntil" timestamp,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "LoginAttempt_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "TazCommitteeForm" (
	"id" serial PRIMARY KEY NOT NULL,
	"requesterUserId" integer NOT NULL,
	"formDate" text NOT NULL,
	"ref" text,
	"pacsId" text,
	"title" text,
	"purpose" text,
	"applicationName" text,
	"routineDetails" text,
	"subroutineDetails" text,
	"versionInfo" text,
	"needBackendAccess" text DEFAULT 'No' NOT NULL,
	"needCoreFtpAccess" text DEFAULT 'No' NOT NULL,
	"needBrowserAccess" text DEFAULT 'No' NOT NULL,
	"browserPortChange" text DEFAULT 'No' NOT NULL,
	"duringTxHour" text DEFAULT 'No' NOT NULL,
	"numTeamMembers" integer DEFAULT 1 NOT NULL,
	"approxScheduleStart" text,
	"approxScheduleEnd" text,
	"execScheduleStart" text,
	"execScheduleEnd" text,
	"impact" text,
	"requesterName" text,
	"requesterDesignation" text,
	"requesterOrganization" text,
	"implementersJson" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "Duty" ALTER COLUMN "allowance1" SET DATA TYPE numeric(12, 2);--> statement-breakpoint
ALTER TABLE "Duty" ALTER COLUMN "allowance2" SET DATA TYPE numeric(12, 2);--> statement-breakpoint
ALTER TABLE "Duty" ALTER COLUMN "totalBill" SET DATA TYPE numeric(12, 2);--> statement-breakpoint
ALTER TABLE "Employee" ADD COLUMN "nameEn" text;--> statement-breakpoint
ALTER TABLE "Employee" ADD COLUMN "designationEn" text;--> statement-breakpoint
ALTER TABLE "Employee" ADD COLUMN "designationShort" text;--> statement-breakpoint
ALTER TABLE "User" ADD COLUMN "nameEn" text;--> statement-breakpoint
ALTER TABLE "HardwareRequisitionItem" ADD CONSTRAINT "HardwareRequisitionItem_requisitionId_HardwareRequisition_id_fk" FOREIGN KEY ("requisitionId") REFERENCES "public"."HardwareRequisition"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "HardwareRequisitionItem" ADD CONSTRAINT "HardwareRequisitionItem_officerUserId_User_id_fk" FOREIGN KEY ("officerUserId") REFERENCES "public"."User"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "HardwareRequisition" ADD CONSTRAINT "HardwareRequisition_requesterUserId_User_id_fk" FOREIGN KEY ("requesterUserId") REFERENCES "public"."User"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "TazCommitteeForm" ADD CONSTRAINT "TazCommitteeForm_requesterUserId_User_id_fk" FOREIGN KEY ("requesterUserId") REFERENCES "public"."User"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_login_attempt_key" ON "LoginAttempt" USING btree ("key");--> statement-breakpoint
CREATE INDEX "idx_login_attempt_locked" ON "LoginAttempt" USING btree ("lockedUntil");--> statement-breakpoint
CREATE INDEX "TazCommitteeForm_requesterUserId_idx" ON "TazCommitteeForm" USING btree ("requesterUserId");--> statement-breakpoint
CREATE INDEX "TazCommitteeForm_formDate_idx" ON "TazCommitteeForm" USING btree ("formDate");--> statement-breakpoint
CREATE INDEX "idx_duties_emp_date" ON "Duty" USING btree ("employeeId","date");--> statement-breakpoint
CREATE INDEX "idx_duties_date_type" ON "Duty" USING btree ("date","type");--> statement-breakpoint
CREATE INDEX "idx_duties_emp_type_date" ON "Duty" USING btree ("employeeId","type","date");--> statement-breakpoint
CREATE INDEX "idx_lunch_bills_cell_month" ON "LunchBill" USING btree ("cellId","month");