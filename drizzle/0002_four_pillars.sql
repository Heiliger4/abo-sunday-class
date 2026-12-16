CREATE SEQUENCE "public"."student_code_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE TABLE "abinet_group" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"abinet_level_id" uuid NOT NULL,
	"name" text NOT NULL,
	"name_am" text,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "abinet_group_id_level_uq" UNIQUE("id","abinet_level_id")
);--> statement-breakpoint
CREATE TABLE "abinet_level" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"name_am" text,
	"description" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE "abinet_placement" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" text NOT NULL,
	"abinet_level_id" uuid NOT NULL,
	"abinet_group_id" uuid,
	"status" text DEFAULT 'active' NOT NULL,
	"start_date" date DEFAULT current_date NOT NULL,
	"end_date" date,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "abinet_placement_closed" CHECK (("abinet_placement"."status" = 'active') = ("abinet_placement"."end_date" is null))
);--> statement-breakpoint
CREATE TABLE "activity_session" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"schedule_entry_id" uuid,
	"section_id" uuid,
	"hymn_group_id" uuid,
	"abinet_level_id" uuid,
	"abinet_group_id" uuid,
	"department_id" uuid,
	"date" date NOT NULL,
	"start_time" time,
	"end_time" time,
	"place" text,
	"status" text DEFAULT 'scheduled' NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "activity_session_target" CHECK (num_nonnulls("activity_session"."section_id", "activity_session"."hymn_group_id", "activity_session"."abinet_level_id", "activity_session"."abinet_group_id", "activity_session"."department_id") = 1)
);--> statement-breakpoint
CREATE TABLE "admin_assignment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"role" text NOT NULL,
	"level_id" uuid,
	"hymn_group_id" uuid,
	"abinet_level_id" uuid,
	"department_id" uuid,
	"start_date" date DEFAULT current_date NOT NULL,
	"end_date" date,
	"status" text DEFAULT 'active' NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "admin_assignment_role" CHECK ("admin_assignment"."role" in ('course','hymn','abinet','department','content')),
	CONSTRAINT "admin_assignment_scope" CHECK (("admin_assignment"."level_id" is null or "admin_assignment"."role" = 'course') and ("admin_assignment"."hymn_group_id" is null or "admin_assignment"."role" = 'hymn') and ("admin_assignment"."abinet_level_id" is null or "admin_assignment"."role" = 'abinet') and (("admin_assignment"."department_id" is not null) = ("admin_assignment"."role" = 'department')))
);--> statement-breakpoint
CREATE TABLE "award" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" text NOT NULL,
	"category" text NOT NULL,
	"title" text NOT NULL,
	"title_am" text,
	"reason" text NOT NULL,
	"awarded_on" date NOT NULL,
	"department_id" uuid,
	"given_by" text,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE "course_weight" (
	"course_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"weight" numeric(5, 2) NOT NULL,
	CONSTRAINT "course_weight_course_id_category_id_pk" PRIMARY KEY("course_id","category_id"),
	CONSTRAINT "course_weight_range" CHECK ("course_weight"."weight" between 0 and 100)
);--> statement-breakpoint
CREATE TABLE "department_membership" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" text NOT NULL,
	"department_id" uuid NOT NULL,
	"role" text DEFAULT 'member' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"start_date" date DEFAULT current_date NOT NULL,
	"end_date" date,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "department_membership_closed" CHECK (("department_membership"."status" = 'active') = ("department_membership"."end_date" is null))
);--> statement-breakpoint
CREATE TABLE "gallery_album" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title_am" text,
	"title_en" text,
	"description_am" text,
	"description_en" text,
	"event_date" date,
	"category" text DEFAULT 'other' NOT NULL,
	"department_id" uuid,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"is_sample" boolean DEFAULT false NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gallery_album_title" CHECK ("gallery_album"."title_am" is not null or "gallery_album"."title_en" is not null)
);--> statement-breakpoint
CREATE TABLE "gallery_photo" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"album_id" uuid NOT NULL,
	"history_event_id" uuid,
	"servant_id" uuid,
	"image" text NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"caption_am" text,
	"caption_en" text,
	"alt_am" text,
	"alt_en" text,
	"taken_on" date,
	"consent" boolean DEFAULT false NOT NULL,
	"shows_minor" boolean DEFAULT false NOT NULL,
	"guardian_consent" boolean DEFAULT false NOT NULL,
	"uploaded_by" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"is_sample" boolean DEFAULT false NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gallery_photo_consent" CHECK ("gallery_photo"."status" <> 'published' or ("gallery_photo"."consent" and (not "gallery_photo"."shows_minor" or "gallery_photo"."guardian_consent")))
);--> statement-breakpoint
CREATE TABLE "history_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title_am" text,
	"title_en" text,
	"date_label" text NOT NULL,
	"year" integer NOT NULL,
	"description_am" text,
	"description_en" text,
	"category" text DEFAULT 'milestone' NOT NULL,
	"photo" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"is_sample" boolean DEFAULT false NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "history_event_title" CHECK ("history_event"."title_am" is not null or "history_event"."title_en" is not null)
);--> statement-breakpoint
CREATE TABLE "hymn_group" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"name_am" text,
	"category" text NOT NULL,
	"description" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE "hymn_membership" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" text NOT NULL,
	"hymn_group_id" uuid NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"start_date" date DEFAULT current_date NOT NULL,
	"end_date" date,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hymn_membership_closed" CHECK (("hymn_membership"."status" = 'active') = ("hymn_membership"."end_date" is null))
);--> statement-breakpoint
CREATE TABLE "schedule_entry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"section_id" uuid,
	"hymn_group_id" uuid,
	"abinet_level_id" uuid,
	"abinet_group_id" uuid,
	"department_id" uuid,
	"day_of_week" integer NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	"place" text NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "schedule_entry_target" CHECK (num_nonnulls("schedule_entry"."section_id", "schedule_entry"."hymn_group_id", "schedule_entry"."abinet_level_id", "schedule_entry"."abinet_group_id", "schedule_entry"."department_id") = 1),
	CONSTRAINT "schedule_entry_day" CHECK ("schedule_entry"."day_of_week" between 0 and 6),
	CONSTRAINT "schedule_entry_times" CHECK ("schedule_entry"."end_time" > "schedule_entry"."start_time")
);--> statement-breakpoint
CREATE TABLE "servant_profile" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"name_am" text,
	"photo" text,
	"role" text NOT NULL,
	"role_am" text,
	"department_id" uuid,
	"standing" text DEFAULT 'current' NOT NULL,
	"start_year" integer,
	"end_year" integer,
	"bio_am" text,
	"bio_en" text,
	"quote_am" text,
	"quote_en" text,
	"consent" boolean DEFAULT false NOT NULL,
	"consent_note" text,
	"linked_user_id" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"is_sample" boolean DEFAULT false NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "servant_profile_consent" CHECK ("servant_profile"."status" <> 'published' or "servant_profile"."consent")
);--> statement-breakpoint
CREATE TABLE "service_department" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"name_am" text,
	"description" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE "shared_material" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"title_am" text,
	"description" text,
	"url" text,
	"file_path" text,
	"file_name" text,
	"level_id" uuid,
	"section_id" uuid,
	"hymn_group_id" uuid,
	"abinet_level_id" uuid,
	"department_id" uuid,
	"status" text DEFAULT 'active' NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shared_material_one_target" CHECK (num_nonnulls("shared_material"."level_id", "shared_material"."section_id", "shared_material"."hymn_group_id", "shared_material"."abinet_level_id", "shared_material"."department_id") <= 1),
	CONSTRAINT "shared_material_content" CHECK ("shared_material"."url" is not null or "shared_material"."file_path" is not null)
);--> statement-breakpoint
CREATE TABLE "student_profile" (
	"user_id" text PRIMARY KEY NOT NULL,
	"code" text DEFAULT 'ABO-' || lpad(nextval('student_code_seq')::text, 5, '0') NOT NULL,
	"birth_date" date,
	"gender" text,
	"guardian_name" text,
	"guardian_relation" text,
	"guardian_phone" text,
	"status" text DEFAULT 'active' NOT NULL,
	"joined_on" date DEFAULT current_date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "student_profile_code_unique" UNIQUE("code"),
	CONSTRAINT "student_profile_status" CHECK ("student_profile"."status" in ('active','inactive','graduated','transferred_out'))
);--> statement-breakpoint
CREATE TABLE "teacher_assignment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"teacher_id" text NOT NULL,
	"section_id" uuid,
	"hymn_group_id" uuid,
	"abinet_level_id" uuid,
	"abinet_group_id" uuid,
	"department_id" uuid,
	"role" text DEFAULT 'lead' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"start_date" date DEFAULT current_date NOT NULL,
	"end_date" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "teacher_assignment_target" CHECK (num_nonnulls("teacher_assignment"."section_id", "teacher_assignment"."hymn_group_id", "teacher_assignment"."abinet_level_id", "teacher_assignment"."abinet_group_id", "teacher_assignment"."department_id") = 1),
	CONSTRAINT "teacher_assignment_no_department" CHECK ("teacher_assignment"."department_id" is null)
);--> statement-breakpoint
CREATE TABLE "teacher_profile" (
	"user_id" text PRIMARY KEY NOT NULL,
	"specialties" text,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
ALTER TABLE "enrollment" DROP CONSTRAINT "enrollment_section_id_section_id_fk";--> statement-breakpoint
DROP INDEX "attendance_uq";--> statement-breakpoint
DROP INDEX "enrollment_uq";--> statement-breakpoint
ALTER TABLE "attendance" ALTER COLUMN "section_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "academic_year" ADD COLUMN "closed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "announcement" ADD COLUMN "level_id" uuid;--> statement-breakpoint
ALTER TABLE "announcement" ADD COLUMN "section_id" uuid;--> statement-breakpoint
ALTER TABLE "announcement" ADD COLUMN "hymn_group_id" uuid;--> statement-breakpoint
ALTER TABLE "announcement" ADD COLUMN "abinet_level_id" uuid;--> statement-breakpoint
ALTER TABLE "announcement" ADD COLUMN "department_id" uuid;--> statement-breakpoint
ALTER TABLE "announcement" ADD COLUMN "publish_on" date;--> statement-breakpoint
ALTER TABLE "announcement" ADD COLUMN "expires_on" date;--> statement-breakpoint
ALTER TABLE "enrollment" ADD COLUMN "start_date" date DEFAULT current_date NOT NULL;--> statement-breakpoint
ALTER TABLE "enrollment" ADD COLUMN "end_date" date;--> statement-breakpoint
ALTER TABLE "enrollment" ADD COLUMN "note" text;--> statement-breakpoint
ALTER TABLE "level" ADD COLUMN "grade_number" integer;--> statement-breakpoint
ALTER TABLE "section" ADD COLUMN "archived_at" timestamp with time zone;--> statement-breakpoint
-- Existing enrollments: take the year from the class, and count from the start of that year.
ALTER TABLE "enrollment" ADD COLUMN "academic_year_id" uuid--> statement-breakpoint
UPDATE "enrollment" e SET "academic_year_id" = s."academic_year_id", "start_date" = y."start_date"
FROM "section" s JOIN "academic_year" y ON y."id" = s."academic_year_id" WHERE s."id" = e."section_id"--> statement-breakpoint
ALTER TABLE "enrollment" ALTER COLUMN "academic_year_id" SET NOT NULL--> statement-breakpoint
UPDATE "enrollment" SET "status" = 'withdrawn' WHERE "status" NOT IN ('active','transferred','promoted','retained','completed','withdrawn')--> statement-breakpoint
-- A student may have one active class per year: keep the newest, close the others as transferred.
UPDATE "enrollment" SET "status" = 'transferred', "note" = 'Closed when one class per year was introduced'
WHERE "id" IN (SELECT "id" FROM (SELECT "id", row_number() OVER (PARTITION BY "student_id", "academic_year_id" ORDER BY "created_at" DESC, "id") AS n FROM "enrollment" WHERE "status" = 'active') d WHERE n > 1)--> statement-breakpoint
UPDATE "enrollment" SET "end_date" = greatest(current_date, "start_date") WHERE "status" <> 'active'--> statement-breakpoint
-- Existing attendance: one session per class and day.
ALTER TABLE "attendance" ADD COLUMN "session_id" uuid--> statement-breakpoint
INSERT INTO "activity_session" ("section_id", "date", "status") SELECT DISTINCT "section_id", "date", 'held' FROM "attendance"--> statement-breakpoint
UPDATE "attendance" a SET "session_id" = s."id" FROM "activity_session" s WHERE s."section_id" = a."section_id" AND s."date" = a."date"--> statement-breakpoint
ALTER TABLE "attendance" ALTER COLUMN "session_id" SET NOT NULL--> statement-breakpoint
-- Every existing student gets the one student profile, with a student code.
INSERT INTO "student_profile" ("user_id", "joined_on") SELECT "id", "created_at"::date FROM "user" WHERE "role" = 'student' ORDER BY "created_at", "id"--> statement-breakpoint
-- Only one year may be the current one.
UPDATE "academic_year" SET "is_current" = false WHERE "is_current" AND "id" <> (SELECT "id" FROM "academic_year" WHERE "is_current" ORDER BY "start_date" DESC LIMIT 1)--> statement-breakpoint
ALTER TABLE "section" ADD CONSTRAINT "section_id_year_uq" UNIQUE("id","academic_year_id");--> statement-breakpoint
ALTER TABLE "abinet_group" ADD CONSTRAINT "abinet_group_abinet_level_id_abinet_level_id_fk" FOREIGN KEY ("abinet_level_id") REFERENCES "public"."abinet_level"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "abinet_placement" ADD CONSTRAINT "abinet_placement_student_id_user_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "abinet_placement" ADD CONSTRAINT "abinet_placement_abinet_level_id_abinet_level_id_fk" FOREIGN KEY ("abinet_level_id") REFERENCES "public"."abinet_level"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "abinet_placement" ADD CONSTRAINT "abinet_placement_group_fk" FOREIGN KEY ("abinet_group_id","abinet_level_id") REFERENCES "public"."abinet_group"("id","abinet_level_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_session" ADD CONSTRAINT "activity_session_schedule_entry_id_schedule_entry_id_fk" FOREIGN KEY ("schedule_entry_id") REFERENCES "public"."schedule_entry"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_session" ADD CONSTRAINT "activity_session_section_id_section_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."section"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_session" ADD CONSTRAINT "activity_session_hymn_group_id_hymn_group_id_fk" FOREIGN KEY ("hymn_group_id") REFERENCES "public"."hymn_group"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_session" ADD CONSTRAINT "activity_session_abinet_level_id_abinet_level_id_fk" FOREIGN KEY ("abinet_level_id") REFERENCES "public"."abinet_level"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_session" ADD CONSTRAINT "activity_session_abinet_group_id_abinet_group_id_fk" FOREIGN KEY ("abinet_group_id") REFERENCES "public"."abinet_group"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_session" ADD CONSTRAINT "activity_session_department_id_service_department_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."service_department"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_assignment" ADD CONSTRAINT "admin_assignment_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_assignment" ADD CONSTRAINT "admin_assignment_level_id_level_id_fk" FOREIGN KEY ("level_id") REFERENCES "public"."level"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_assignment" ADD CONSTRAINT "admin_assignment_hymn_group_id_hymn_group_id_fk" FOREIGN KEY ("hymn_group_id") REFERENCES "public"."hymn_group"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_assignment" ADD CONSTRAINT "admin_assignment_abinet_level_id_abinet_level_id_fk" FOREIGN KEY ("abinet_level_id") REFERENCES "public"."abinet_level"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_assignment" ADD CONSTRAINT "admin_assignment_department_id_service_department_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."service_department"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_assignment" ADD CONSTRAINT "admin_assignment_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "award" ADD CONSTRAINT "award_student_id_user_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "award" ADD CONSTRAINT "award_department_id_service_department_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."service_department"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "award" ADD CONSTRAINT "award_given_by_user_id_fk" FOREIGN KEY ("given_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_weight" ADD CONSTRAINT "course_weight_course_id_course_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."course"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_weight" ADD CONSTRAINT "course_weight_category_id_assessment_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."assessment_category"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "department_membership" ADD CONSTRAINT "department_membership_student_id_user_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "department_membership" ADD CONSTRAINT "department_membership_department_id_service_department_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."service_department"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery_album" ADD CONSTRAINT "gallery_album_department_id_service_department_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."service_department"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery_album" ADD CONSTRAINT "gallery_album_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery_photo" ADD CONSTRAINT "gallery_photo_album_id_gallery_album_id_fk" FOREIGN KEY ("album_id") REFERENCES "public"."gallery_album"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery_photo" ADD CONSTRAINT "gallery_photo_history_event_id_history_event_id_fk" FOREIGN KEY ("history_event_id") REFERENCES "public"."history_event"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery_photo" ADD CONSTRAINT "gallery_photo_servant_id_servant_profile_id_fk" FOREIGN KEY ("servant_id") REFERENCES "public"."servant_profile"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery_photo" ADD CONSTRAINT "gallery_photo_uploaded_by_user_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery_photo" ADD CONSTRAINT "gallery_photo_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "history_event" ADD CONSTRAINT "history_event_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hymn_membership" ADD CONSTRAINT "hymn_membership_student_id_user_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hymn_membership" ADD CONSTRAINT "hymn_membership_hymn_group_id_hymn_group_id_fk" FOREIGN KEY ("hymn_group_id") REFERENCES "public"."hymn_group"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedule_entry" ADD CONSTRAINT "schedule_entry_section_id_section_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."section"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedule_entry" ADD CONSTRAINT "schedule_entry_hymn_group_id_hymn_group_id_fk" FOREIGN KEY ("hymn_group_id") REFERENCES "public"."hymn_group"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedule_entry" ADD CONSTRAINT "schedule_entry_abinet_level_id_abinet_level_id_fk" FOREIGN KEY ("abinet_level_id") REFERENCES "public"."abinet_level"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedule_entry" ADD CONSTRAINT "schedule_entry_abinet_group_id_abinet_group_id_fk" FOREIGN KEY ("abinet_group_id") REFERENCES "public"."abinet_group"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "schedule_entry" ADD CONSTRAINT "schedule_entry_department_id_service_department_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."service_department"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "servant_profile" ADD CONSTRAINT "servant_profile_department_id_service_department_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."service_department"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "servant_profile" ADD CONSTRAINT "servant_profile_linked_user_id_user_id_fk" FOREIGN KEY ("linked_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "servant_profile" ADD CONSTRAINT "servant_profile_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shared_material" ADD CONSTRAINT "shared_material_level_id_level_id_fk" FOREIGN KEY ("level_id") REFERENCES "public"."level"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shared_material" ADD CONSTRAINT "shared_material_section_id_section_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."section"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shared_material" ADD CONSTRAINT "shared_material_hymn_group_id_hymn_group_id_fk" FOREIGN KEY ("hymn_group_id") REFERENCES "public"."hymn_group"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shared_material" ADD CONSTRAINT "shared_material_abinet_level_id_abinet_level_id_fk" FOREIGN KEY ("abinet_level_id") REFERENCES "public"."abinet_level"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shared_material" ADD CONSTRAINT "shared_material_department_id_service_department_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."service_department"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shared_material" ADD CONSTRAINT "shared_material_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_profile" ADD CONSTRAINT "student_profile_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teacher_assignment" ADD CONSTRAINT "teacher_assignment_teacher_id_user_id_fk" FOREIGN KEY ("teacher_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teacher_assignment" ADD CONSTRAINT "teacher_assignment_section_id_section_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."section"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teacher_assignment" ADD CONSTRAINT "teacher_assignment_hymn_group_id_hymn_group_id_fk" FOREIGN KEY ("hymn_group_id") REFERENCES "public"."hymn_group"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teacher_assignment" ADD CONSTRAINT "teacher_assignment_abinet_level_id_abinet_level_id_fk" FOREIGN KEY ("abinet_level_id") REFERENCES "public"."abinet_level"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teacher_assignment" ADD CONSTRAINT "teacher_assignment_abinet_group_id_abinet_group_id_fk" FOREIGN KEY ("abinet_group_id") REFERENCES "public"."abinet_group"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teacher_assignment" ADD CONSTRAINT "teacher_assignment_department_id_service_department_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."service_department"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teacher_profile" ADD CONSTRAINT "teacher_profile_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "abinet_placement_one_active" ON "abinet_placement" USING btree ("student_id") WHERE "abinet_placement"."status" = 'active';--> statement-breakpoint
CREATE INDEX "abinet_placement_level_idx" ON "abinet_placement" USING btree ("abinet_level_id");--> statement-breakpoint
CREATE UNIQUE INDEX "activity_session_entry_date_uq" ON "activity_session" USING btree ("schedule_entry_id","date");--> statement-breakpoint
CREATE INDEX "activity_session_date_idx" ON "activity_session" USING btree ("date");--> statement-breakpoint
CREATE INDEX "activity_session_section_idx" ON "activity_session" USING btree ("section_id","date");--> statement-breakpoint
CREATE INDEX "admin_assignment_user_idx" ON "admin_assignment" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "award_student_idx" ON "award" USING btree ("student_id");--> statement-breakpoint
CREATE UNIQUE INDEX "department_membership_one_active" ON "department_membership" USING btree ("student_id","department_id") WHERE "department_membership"."status" = 'active';--> statement-breakpoint
CREATE INDEX "department_membership_department_idx" ON "department_membership" USING btree ("department_id");--> statement-breakpoint
CREATE INDEX "gallery_album_status_idx" ON "gallery_album" USING btree ("status","sort_order");--> statement-breakpoint
CREATE INDEX "gallery_photo_album_idx" ON "gallery_photo" USING btree ("album_id","sort_order");--> statement-breakpoint
CREATE INDEX "history_event_status_idx" ON "history_event" USING btree ("status","year");--> statement-breakpoint
CREATE UNIQUE INDEX "hymn_membership_one_active" ON "hymn_membership" USING btree ("student_id") WHERE "hymn_membership"."status" = 'active';--> statement-breakpoint
CREATE INDEX "hymn_membership_group_idx" ON "hymn_membership" USING btree ("hymn_group_id");--> statement-breakpoint
CREATE INDEX "schedule_entry_day_idx" ON "schedule_entry" USING btree ("day_of_week","status");--> statement-breakpoint
CREATE INDEX "servant_profile_status_idx" ON "servant_profile" USING btree ("status","sort_order");--> statement-breakpoint
CREATE INDEX "student_profile_status_idx" ON "student_profile" USING btree ("status");--> statement-breakpoint
CREATE INDEX "teacher_assignment_teacher_idx" ON "teacher_assignment" USING btree ("teacher_id","status");--> statement-breakpoint
ALTER TABLE "announcement" ADD CONSTRAINT "announcement_level_id_level_id_fk" FOREIGN KEY ("level_id") REFERENCES "public"."level"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "announcement" ADD CONSTRAINT "announcement_section_id_section_id_fk" FOREIGN KEY ("section_id") REFERENCES "public"."section"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "announcement" ADD CONSTRAINT "announcement_hymn_group_id_hymn_group_id_fk" FOREIGN KEY ("hymn_group_id") REFERENCES "public"."hymn_group"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "announcement" ADD CONSTRAINT "announcement_abinet_level_id_abinet_level_id_fk" FOREIGN KEY ("abinet_level_id") REFERENCES "public"."abinet_level"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "announcement" ADD CONSTRAINT "announcement_department_id_service_department_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."service_department"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "attendance" ADD CONSTRAINT "attendance_session_id_activity_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."activity_session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrollment" ADD CONSTRAINT "enrollment_section_year_fk" FOREIGN KEY ("section_id","academic_year_id") REFERENCES "public"."section"("id","academic_year_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "academic_year_one_current" ON "academic_year" USING btree ("is_current") WHERE "academic_year"."is_current";--> statement-breakpoint
CREATE UNIQUE INDEX "attendance_session_student_uq" ON "attendance" USING btree ("session_id","student_id");--> statement-breakpoint
CREATE INDEX "attendance_section_idx" ON "attendance" USING btree ("section_id","date");--> statement-breakpoint
CREATE UNIQUE INDEX "enrollment_one_active" ON "enrollment" USING btree ("student_id","academic_year_id") WHERE "enrollment"."status" = 'active';--> statement-breakpoint
CREATE INDEX "enrollment_student_idx" ON "enrollment" USING btree ("student_id");--> statement-breakpoint
ALTER TABLE "level" ADD CONSTRAINT "level_grade_number_unique" UNIQUE("grade_number");--> statement-breakpoint
ALTER TABLE "announcement" ADD CONSTRAINT "announcement_one_target" CHECK (num_nonnulls("announcement"."course_id", "announcement"."level_id", "announcement"."section_id", "announcement"."hymn_group_id", "announcement"."abinet_level_id", "announcement"."department_id") <= 1);--> statement-breakpoint
ALTER TABLE "announcement" ADD CONSTRAINT "announcement_dates" CHECK ("announcement"."expires_on" is null or "announcement"."publish_on" is null or "announcement"."expires_on" >= "announcement"."publish_on");--> statement-breakpoint
ALTER TABLE "enrollment" ADD CONSTRAINT "enrollment_status" CHECK ("enrollment"."status" in ('active','transferred','promoted','retained','completed','withdrawn'));--> statement-breakpoint
ALTER TABLE "enrollment" ADD CONSTRAINT "enrollment_closed" CHECK (("enrollment"."status" = 'active') = ("enrollment"."end_date" is null));--> statement-breakpoint
ALTER TABLE "level" ADD CONSTRAINT "level_grade_range" CHECK ("level"."grade_number" between 1 and 12);--> statement-breakpoint
ALTER TABLE "mark" ADD CONSTRAINT "mark_not_negative" CHECK ("mark"."score" >= 0);