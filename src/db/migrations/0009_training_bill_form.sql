CREATE TABLE "TrainingBill" (
	"id" serial PRIMARY KEY NOT NULL,
	"requesterUserId" integer NOT NULL,
	"trainingMode" text DEFAULT 'OFFLINE' NOT NULL,
	"trainingScope" text DEFAULT 'DEPARTMENTAL' NOT NULL,
	"departmentName" text NOT NULL,
	"locationType" text DEFAULT 'HEAD_OFFICE' NOT NULL,
	"customLocation" text,
	"trainingTopic" text NOT NULL,
	"refNo" text NOT NULL,
	"refDate" text NOT NULL,
	"durationMode" text DEFAULT 'SINGLE' NOT NULL,
	"startDate" text NOT NULL,
	"endDate" text NOT NULL,
	"workingDays" integer DEFAULT 1 NOT NULL,
	"expenseType" text DEFAULT 'CONVEYANCE' NOT NULL,
	"customExpenseLabel" text,
	"dailyRate" integer DEFAULT 400 NOT NULL,
	"totalAmount" integer DEFAULT 400 NOT NULL,
	"signatureDate" text NOT NULL,
	"applicantName" text NOT NULL,
	"applicantDesignation" text NOT NULL,
	"applicantBankId" text NOT NULL,
	"applicantFileNo" text,
	"subjectLine" text NOT NULL,
	"status" text DEFAULT 'Submitted' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "TrainingBill" ADD CONSTRAINT "TrainingBill_requesterUserId_User_id_fk" FOREIGN KEY ("requesterUserId") REFERENCES "public"."User"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "TrainingBill_requesterUserId_idx" ON "TrainingBill" USING btree ("requesterUserId");--> statement-breakpoint
CREATE INDEX "TrainingBill_signatureDate_idx" ON "TrainingBill" USING btree ("signatureDate");