import { relations, sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgSequence,
  pgTable,
  primaryKey,
  text,
  time,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/* ───────────────────────── Better Auth core tables ───────────────────────── */

export const user = pgTable(
  "user",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    // username plugin
    username: text("username").unique(),
    displayUsername: text("display_username"),
    // admin plugin
    role: text("role").notNull().default("student"),
    banned: boolean("banned").default(false),
    banReason: text("ban_reason"),
    banExpires: timestamp("ban_expires", { withTimezone: true }),
    // app fields
    nameAm: text("name_am"),
    phone: text("phone"),
    mustChangePassword: boolean("must_change_password").notNull().default(true),
  },
  (t) => [index("user_role_idx").on(t.role)],
);

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    impersonatedBy: text("impersonated_by"),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/* ───────────────────────────── Site content (CMS) ───────────────────────────── */

/** Key/value settings: institution name, contact, hero video, grading policy, etc. */
export const siteSetting = pgTable("site_setting", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: updatedAt(),
});

export const program = pgTable("program", {
  id: uuid("id").primaryKey().defaultRandom(),
  titleEn: text("title_en").notNull(),
  titleAm: text("title_am"),
  descriptionEn: text("description_en").notNull().default(""),
  descriptionAm: text("description_am"),
  icon: text("icon").notNull().default("book"),
  sortOrder: integer("sort_order").notNull().default(0),
  published: boolean("published").notNull().default(true),
  createdAt: createdAt(),
});

/** The audience a notice or a shared material is meant for. Real foreign keys, at most one filled in. */
const audienceColumns = () => ({
  levelId: uuid("level_id").references((): AnyPgColumn => level.id, { onDelete: "cascade" }),
  sectionId: uuid("section_id").references((): AnyPgColumn => section.id, { onDelete: "cascade" }),
  hymnGroupId: uuid("hymn_group_id").references((): AnyPgColumn => hymnGroup.id, { onDelete: "cascade" }),
  abinetLevelId: uuid("abinet_level_id").references((): AnyPgColumn => abinetLevel.id, { onDelete: "cascade" }),
  departmentId: uuid("department_id").references((): AnyPgColumn => serviceDepartment.id, { onDelete: "cascade" }),
});

export const audienceEnum = pgEnum("audience", ["public", "all", "teachers", "students"]);

export const announcement = pgTable(
  "announcement",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    titleEn: text("title_en").notNull(),
    titleAm: text("title_am"),
    bodyEn: text("body_en").notNull().default(""),
    bodyAm: text("body_am"),
    audience: audienceEnum("audience").notNull().default("public"),
    /** Optional: restrict to a single course (teacher announcements). */
    courseId: uuid("course_id").references(() => course.id, { onDelete: "cascade" }),
    /** Optional: restrict to one grade, class, hymn group, Abinet level or department (at most one). */
    ...audienceColumns(),
    pinned: boolean("pinned").notNull().default(false),
    eventDate: date("event_date"),
    /** Shown from publishOn until the end of expiresOn (both optional). */
    publishOn: date("publish_on"),
    expiresOn: date("expires_on"),
    authorId: text("author_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [
    index("announcement_audience_idx").on(t.audience, t.createdAt),
    check(
      "announcement_one_target",
      sql`num_nonnulls(${t.courseId}, ${t.levelId}, ${t.sectionId}, ${t.hymnGroupId}, ${t.abinetLevelId}, ${t.departmentId}) <= 1`,
    ),
    check("announcement_dates", sql`${t.expiresOn} is null or ${t.publishOn} is null or ${t.expiresOn} >= ${t.publishOn}`),
  ],
);

/* ──────────────────────────── Academic structure ──────────────────────────── */

export const academicYear = pgTable(
  "academic_year",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    isCurrent: boolean("is_current").notNull().default(false),
    /** Once set, the year is read-only history (only the main admin may correct it). */
    closedAt: timestamp("closed_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("academic_year_one_current").on(t.isCurrent).where(sql`${t.isCurrent}`)],
);

export const term = pgTable("term", {
  id: uuid("id").primaryKey().defaultRandom(),
  academicYearId: uuid("academic_year_id")
    .notNull()
    .references(() => academicYear.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  startDate: date("start_date"),
  endDate: date("end_date"),
  sortOrder: integer("sort_order").notNull().default(0),
});

/**
 * A course level: grades 1 to 12. Levels without a grade number come from before
 * grades were introduced; they keep their history but take no new classes.
 */
export const level = pgTable(
  "level",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    nameAm: text("name_am"),
    description: text("description"),
    gradeNumber: integer("grade_number").unique(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [check("level_grade_range", sql`${t.gradeNumber} between 1 and 12`)],
);

/** Class / section within a level for an academic year. */
export const section = pgTable(
  "section",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    academicYearId: uuid("academic_year_id")
      .notNull()
      .references(() => academicYear.id, { onDelete: "cascade" }),
    levelId: uuid("level_id")
      .notNull()
      .references(() => level.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    homeroomTeacherId: text("homeroom_teacher_id").references(() => user.id, { onDelete: "set null" }),
    capacity: integer("capacity"),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
  },
  (t) => [
    index("section_year_idx").on(t.academicYearId),
    // Lets an enrollment prove that its year is the year of its class.
    unique("section_id_year_uq").on(t.id, t.academicYearId),
  ],
);

export const subject = pgTable("subject", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  nameAm: text("name_am"),
  description: text("description"),
  createdAt: createdAt(),
});

/** A course = a subject taught to a section by a teacher. */
export const course = pgTable(
  "course",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sectionId: uuid("section_id")
      .notNull()
      .references(() => section.id, { onDelete: "cascade" }),
    subjectId: uuid("subject_id")
      .notNull()
      .references(() => subject.id, { onDelete: "restrict" }),
    teacherId: text("teacher_id").references(() => user.id, { onDelete: "set null" }),
    description: text("description"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("course_section_subject_uq").on(t.sectionId, t.subjectId),
    index("course_teacher_idx").on(t.teacherId),
  ],
);

/**
 * Places a student in a class for an academic year. Never overwritten: a transfer
 * or a promotion closes the row (status, end date) and opens a new one.
 */
export const enrollment = pgTable(
  "enrollment",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    studentId: text("student_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    sectionId: uuid("section_id").notNull(),
    academicYearId: uuid("academic_year_id").notNull(),
    status: text("status", { enum: ["active", "transferred", "promoted", "retained", "completed", "withdrawn"] })
      .notNull()
      .default("active"),
    startDate: date("start_date").notNull().default(sql`current_date`),
    endDate: date("end_date"),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [
    foreignKey({
      name: "enrollment_section_year_fk",
      columns: [t.sectionId, t.academicYearId],
      foreignColumns: [section.id, section.academicYearId],
    }).onDelete("cascade"),
    uniqueIndex("enrollment_one_active").on(t.studentId, t.academicYearId).where(sql`${t.status} = 'active'`),
    index("enrollment_section_idx").on(t.sectionId),
    index("enrollment_student_idx").on(t.studentId),
    check("enrollment_status", sql`${t.status} in ('active','transferred','promoted','retained','completed','withdrawn')`),
    check("enrollment_closed", sql`(${t.status} = 'active') = (${t.endDate} is null)`),
  ],
);

/* ─────────────────────────────── Learning ─────────────────────────────── */

export const materialKindEnum = pgEnum("material_kind", ["file", "link", "video"]);

export const material = pgTable(
  "material",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => course.id, { onDelete: "cascade" }),
    topic: text("topic").notNull().default("General"),
    title: text("title").notNull(),
    description: text("description"),
    kind: materialKindEnum("kind").notNull(),
    url: text("url"),
    filePath: text("file_path"),
    fileName: text("file_name"),
    mimeType: text("mime_type"),
    size: integer("size"),
    published: boolean("published").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("material_course_idx").on(t.courseId)],
);

export const assignment = pgTable(
  "assignment",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => course.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    instructions: text("instructions").notNull().default(""),
    resourceUrl: text("resource_url"),
    attachmentPath: text("attachment_path"),
    attachmentName: text("attachment_name"),
    dueAt: timestamp("due_at", { withTimezone: true }),
    maxScore: numeric("max_score", { precision: 7, scale: 2 }).notNull().default("100"),
    /** Gradebook item that receives this assignment's marks. */
    assessmentId: uuid("assessment_id").references(() => assessment.id, { onDelete: "set null" }),
    published: boolean("published").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index("assignment_course_idx").on(t.courseId)],
);

export const submission = pgTable(
  "submission",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    assignmentId: uuid("assignment_id")
      .notNull()
      .references(() => assignment.id, { onDelete: "cascade" }),
    studentId: text("student_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    text: text("text"),
    filePath: text("file_path"),
    fileName: text("file_name"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
    score: numeric("score", { precision: 7, scale: 2 }),
    feedback: text("feedback"),
    gradedAt: timestamp("graded_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("submission_uq").on(t.assignmentId, t.studentId)],
);

export const quiz = pgTable(
  "quiz",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => course.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    opensAt: timestamp("opens_at", { withTimezone: true }),
    closesAt: timestamp("closes_at", { withTimezone: true }),
    timeLimitMinutes: integer("time_limit_minutes"),
    assessmentId: uuid("assessment_id").references(() => assessment.id, { onDelete: "set null" }),
    published: boolean("published").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("quiz_course_idx").on(t.courseId)],
);

export const questionTypeEnum = pgEnum("question_type", ["single", "multiple", "true_false", "short"]);

export const quizQuestion = pgTable("quiz_question", {
  id: uuid("id").primaryKey().defaultRandom(),
  quizId: uuid("quiz_id")
    .notNull()
    .references(() => quiz.id, { onDelete: "cascade" }),
  prompt: text("prompt").notNull(),
  type: questionTypeEnum("type").notNull(),
  options: jsonb("options").$type<string[]>().notNull().default([]),
  /** Indexes of correct options, or accepted answers for short questions. */
  correct: jsonb("correct").$type<(number | string)[]>().notNull().default([]),
  points: numeric("points", { precision: 6, scale: 2 }).notNull().default("1"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const quizAttempt = pgTable(
  "quiz_attempt",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    quizId: uuid("quiz_id")
      .notNull()
      .references(() => quiz.id, { onDelete: "cascade" }),
    studentId: text("student_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    answers: jsonb("answers").$type<Record<string, (number | string)[]>>().notNull().default({}),
    score: numeric("score", { precision: 7, scale: 2 }),
    maxScore: numeric("max_score", { precision: 7, scale: 2 }),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("quiz_attempt_uq").on(t.quizId, t.studentId)],
);

/* ─────────────────────────────── Grading ─────────────────────────────── */

export const gradingScale = pgTable("grading_scale", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  passingPercent: numeric("passing_percent", { precision: 5, scale: 2 }).notNull().default("50"),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: createdAt(),
});

export const gradeBand = pgTable("grade_band", {
  id: uuid("id").primaryKey().defaultRandom(),
  scaleId: uuid("scale_id")
    .notNull()
    .references(() => gradingScale.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  minPercent: numeric("min_percent", { precision: 5, scale: 2 }).notNull(),
  remark: text("remark"),
});

/** Assessment categories with weights, e.g. Assignments 20%, Mid 30%, Final 50%. */
export const assessmentCategory = pgTable("assessment_category", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  nameAm: text("name_am"),
  weight: numeric("weight", { precision: 5, scale: 2 }).notNull(),
  expectedCount: integer("expected_count").notNull().default(1),
  defaultMaxMarks: numeric("default_max_marks", { precision: 7, scale: 2 }).notNull().default("100"),
  sortOrder: integer("sort_order").notNull().default(0),
});

/** Weights for one course, where they differ from the school-wide ones. 0 = this course does not use the category. */
export const courseWeight = pgTable(
  "course_weight",
  {
    courseId: uuid("course_id")
      .notNull()
      .references(() => course.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => assessmentCategory.id, { onDelete: "cascade" }),
    weight: numeric("weight", { precision: 5, scale: 2 }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.courseId, t.categoryId] }), check("course_weight_range", sql`${t.weight} between 0 and 100`)],
);

/** A gradebook column for a course in a term. */
export const assessment = pgTable(
  "assessment",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => course.id, { onDelete: "cascade" }),
    termId: uuid("term_id")
      .notNull()
      .references(() => term.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => assessmentCategory.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    maxMarks: numeric("max_marks", { precision: 7, scale: 2 }).notNull(),
    heldOn: date("held_on"),
    createdAt: createdAt(),
  },
  (t) => [index("assessment_course_term_idx").on(t.courseId, t.termId)],
);

export const mark = pgTable(
  "mark",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    assessmentId: uuid("assessment_id")
      .notNull()
      .references(() => assessment.id, { onDelete: "cascade" }),
    studentId: text("student_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    score: numeric("score", { precision: 7, scale: 2 }),
    remark: text("remark"),
    updatedBy: text("updated_by").references(() => user.id, { onDelete: "set null" }),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("mark_uq").on(t.assessmentId, t.studentId), check("mark_not_negative", sql`${t.score} >= 0`)],
);

export type GradeSnapshotRow = {
  studentId: string;
  studentName: string;
  percent: number;
  letter: string;
  remark: string | null;
  passed: boolean;
  /** Assessments without a mark. They count as zero in the total, but are reported as missing. */
  missing?: number;
  breakdown: { category: string; categoryAm?: string | null; weight: number; percent: number; points?: number }[];
};

/**
 * Published grades are frozen snapshots: later changes to weights or scales
 * never alter what was already published. Re-publishing creates a new version.
 */
export const gradePublication = pgTable(
  "grade_publication",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => course.id, { onDelete: "cascade" }),
    termId: uuid("term_id")
      .notNull()
      .references(() => term.id, { onDelete: "cascade" }),
    version: integer("version").notNull().default(1),
    isCurrent: boolean("is_current").notNull().default(true),
    rules: jsonb("rules").notNull(),
    rows: jsonb("rows").$type<GradeSnapshotRow[]>().notNull(),
    publishedBy: text("published_by").references(() => user.id, { onDelete: "set null" }),
    publishedAt: timestamp("published_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("grade_pub_course_term_idx").on(t.courseId, t.termId)],
);

/* ─────────────────────────────── Attendance ─────────────────────────────── */

export const attendanceStatusEnum = pgEnum("attendance_status", ["present", "absent", "late", "excused"]);

/** One student at one session. sectionId and date repeat the session's, for fast course reports. */
export const attendance = pgTable(
  "attendance",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => activitySession.id, { onDelete: "cascade" }),
    /** Only for course classes; empty for hymn study, Abinet and departments. */
    sectionId: uuid("section_id").references(() => section.id, { onDelete: "cascade" }),
    studentId: text("student_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    status: attendanceStatusEnum("status").notNull(),
    note: text("note"),
    recordedBy: text("recorded_by").references(() => user.id, { onDelete: "set null" }),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("attendance_session_student_uq").on(t.sessionId, t.studentId),
    index("attendance_student_idx").on(t.studentId),
    index("attendance_section_idx").on(t.sectionId, t.date),
  ],
);

/* ──────────────────────────── Online video courses ──────────────────────────── */

export const visibilityEnum = pgEnum("visibility", ["public", "members"]);

export const onlineCourse = pgTable("online_course", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  titleEn: text("title_en").notNull(),
  titleAm: text("title_am"),
  descriptionEn: text("description_en").notNull().default(""),
  descriptionAm: text("description_am"),
  coverUrl: text("cover_url"),
  instructor: text("instructor"),
  visibility: visibilityEnum("visibility").notNull().default("public"),
  published: boolean("published").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: createdAt(),
});

export const onlineLesson = pgTable(
  "online_lesson",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    courseId: uuid("course_id")
      .notNull()
      .references(() => onlineCourse.id, { onDelete: "cascade" }),
    titleEn: text("title_en").notNull(),
    titleAm: text("title_am"),
    summaryEn: text("summary_en"),
    summaryAm: text("summary_am"),
    videoUrl: text("video_url").notNull(),
    durationLabel: text("duration_label"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("online_lesson_course_idx").on(t.courseId)],
);

export const lessonProgress = pgTable(
  "lesson_progress",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    lessonId: uuid("lesson_id")
      .notNull()
      .references(() => onlineLesson.id, { onDelete: "cascade" }),
    completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("lesson_progress_uq").on(t.userId, t.lessonId)],
);

/* ──────────────────────────────── Blog ──────────────────────────────── */

export const postStatusEnum = pgEnum("post_status", ["draft", "published"]);

export const blogCategory = pgTable("blog_category", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  nameEn: text("name_en").notNull(),
  nameAm: text("name_am"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: createdAt(),
});

export const blogPost = pgTable(
  "blog_post",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    titleEn: text("title_en").notNull(),
    titleAm: text("title_am"),
    excerptEn: text("excerpt_en"),
    excerptAm: text("excerpt_am"),
    /** Sanitized HTML from the rich-text editor. */
    contentEn: text("content_en").notNull().default(""),
    contentAm: text("content_am"),
    coverUrl: text("cover_url"),
    categoryId: uuid("category_id").references(() => blogCategory.id, { onDelete: "set null" }),
    authorId: text("author_id").references(() => user.id, { onDelete: "set null" }),
    tags: text("tags").array().notNull().default([]),
    status: postStatusEnum("status").notNull().default("draft"),
    featured: boolean("featured").notNull().default(false),
    readingMinutes: integer("reading_minutes").notNull().default(1),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("blog_post_status_idx").on(t.status, t.publishedAt),
    index("blog_post_category_idx").on(t.categoryId),
    index("blog_post_author_idx").on(t.authorId),
  ],
);

/* ─────────────────────────── Daily programmes ─────────────────────────── */

export type ProgramStep = {
  start: string; // "HH:MM"
  end?: string | null;
  titleEn: string;
  titleAm?: string | null;
  detailsEn?: string | null;
  detailsAm?: string | null;
  lead?: string | null; // who leads / where
  /** Full content behind the "Content" link: hymn lyrics, a reading, a prayer. */
  contentEn?: string | null;
  contentAm?: string | null;
  image?: string | null; // shown with the content
};

export const dayProgram = pgTable(
  "day_program",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    date: date("date").notNull(),
    titleEn: text("title_en").notNull(),
    titleAm: text("title_am"),
    noteEn: text("note_en"),
    noteAm: text("note_am"),
    steps: jsonb("steps").$type<ProgramStep[]>().notNull().default([]),
    published: boolean("published").notNull().default(false),
    authorId: text("author_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("day_program_date_idx").on(t.date)],
);

/* ─────────────────────────────── People ─────────────────────────────── */

/** Numbers for new student codes: ABO-00001, ABO-00002, … */
export const studentCodeSeq = pgSequence("student_code_seq", { startWith: 1 });

/**
 * The one student profile. Its key is the account itself, so a student can never
 * have two: class, hymn group, Abinet level and departments all hang off user.id.
 */
export const studentProfile = pgTable(
  "student_profile",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    code: text("code")
      .notNull()
      .unique()
      .default(sql`'ABO-' || lpad(nextval('student_code_seq')::text, 5, '0')`),
    birthDate: date("birth_date"),
    gender: text("gender", { enum: ["male", "female"] }),
    guardianName: text("guardian_name"),
    guardianRelation: text("guardian_relation"),
    guardianPhone: text("guardian_phone"),
    status: text("status", { enum: ["active", "inactive", "graduated", "transferred_out"] }).notNull().default("active"),
    joinedOn: date("joined_on").notNull().default(sql`current_date`),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("student_profile_status_idx").on(t.status),
    check("student_profile_status", sql`${t.status} in ('active','inactive','graduated','transferred_out')`),
  ],
);

/** Anyone can be given one, including a student or an admin who also teaches. */
export const teacherProfile = pgTable("teacher_profile", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  specialties: text("specialties"),
  status: text("status", { enum: ["active", "inactive"] }).notNull().default("active"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/**
 * Scoped admin roles. The scope is data: an empty scope column means the whole
 * pillar, a filled one means just that grade, group, level or department.
 * The main admin is user.role = 'admin' and needs no row here.
 */
export const adminAssignment = pgTable(
  "admin_assignment",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["course", "hymn", "abinet", "department", "content"] }).notNull(),
    levelId: uuid("level_id").references(() => level.id, { onDelete: "cascade" }),
    hymnGroupId: uuid("hymn_group_id").references(() => hymnGroup.id, { onDelete: "cascade" }),
    abinetLevelId: uuid("abinet_level_id").references(() => abinetLevel.id, { onDelete: "cascade" }),
    departmentId: uuid("department_id").references(() => serviceDepartment.id, { onDelete: "cascade" }),
    startDate: date("start_date").notNull().default(sql`current_date`),
    endDate: date("end_date"),
    status: text("status", { enum: ["active", "ended"] }).notNull().default("active"),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [
    index("admin_assignment_user_idx").on(t.userId, t.status),
    check("admin_assignment_role", sql`${t.role} in ('course','hymn','abinet','department','content')`),
    // The scope must belong to the role, and a department admin always has a department.
    check(
      "admin_assignment_scope",
      sql`(${t.levelId} is null or ${t.role} = 'course') and (${t.hymnGroupId} is null or ${t.role} = 'hymn') and (${t.abinetLevelId} is null or ${t.role} = 'abinet') and ((${t.departmentId} is not null) = (${t.role} = 'department'))`,
    ),
  ],
);

/* ────────────────── Hymn study, Abinet and service departments ────────────────── */

const unitStatus = () => text("status", { enum: ["active", "archived"] }).notNull().default("active");

export const hymnGroup = pgTable("hymn_group", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  nameAm: text("name_am"),
  category: text("category", { enum: ["children", "central", "youth"] }).notNull(),
  description: text("description"),
    descriptionAm: text("description_am"),
  sortOrder: integer("sort_order").notNull().default(0),
  status: unitStatus(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const hymnMembership = pgTable(
  "hymn_membership",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    studentId: text("student_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    hymnGroupId: uuid("hymn_group_id")
      .notNull()
      .references(() => hymnGroup.id, { onDelete: "restrict" }),
    status: text("status", { enum: ["active", "moved", "left"] }).notNull().default("active"),
    startDate: date("start_date").notNull().default(sql`current_date`),
    endDate: date("end_date"),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("hymn_membership_one_active").on(t.studentId).where(sql`${t.status} = 'active'`),
    index("hymn_membership_group_idx").on(t.hymnGroupId),
    check("hymn_membership_closed", sql`(${t.status} = 'active') = (${t.endDate} is null)`),
  ],
);

export const abinetLevel = pgTable("abinet_level", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  nameAm: text("name_am"),
  description: text("description"),
    descriptionAm: text("description_am"),
  sortOrder: integer("sort_order").notNull().default(0),
  status: unitStatus(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** Optional teaching groups, for a level with too many students for one teacher. */
export const abinetGroup = pgTable(
  "abinet_group",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    abinetLevelId: uuid("abinet_level_id")
      .notNull()
      .references(() => abinetLevel.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    nameAm: text("name_am"),
    status: unitStatus(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [unique("abinet_group_id_level_uq").on(t.id, t.abinetLevelId)],
);

export const abinetPlacement = pgTable(
  "abinet_placement",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    studentId: text("student_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    abinetLevelId: uuid("abinet_level_id")
      .notNull()
      .references(() => abinetLevel.id, { onDelete: "restrict" }),
    abinetGroupId: uuid("abinet_group_id"),
    status: text("status", { enum: ["active", "advanced", "moved", "left"] }).notNull().default("active"),
    startDate: date("start_date").notNull().default(sql`current_date`),
    endDate: date("end_date"),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [
    // The group must be a group of this level.
    foreignKey({
      name: "abinet_placement_group_fk",
      columns: [t.abinetGroupId, t.abinetLevelId],
      foreignColumns: [abinetGroup.id, abinetGroup.abinetLevelId],
    }),
    uniqueIndex("abinet_placement_one_active").on(t.studentId).where(sql`${t.status} = 'active'`),
    index("abinet_placement_level_idx").on(t.abinetLevelId),
    check("abinet_placement_closed", sql`(${t.status} = 'active') = (${t.endDate} is null)`),
  ],
);

export const serviceDepartment = pgTable("service_department", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  nameAm: text("name_am"),
  description: text("description"),
    descriptionAm: text("description_am"),
  sortOrder: integer("sort_order").notNull().default(0),
  status: unitStatus(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const departmentMembership = pgTable(
  "department_membership",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    studentId: text("student_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    departmentId: uuid("department_id")
      .notNull()
      .references(() => serviceDepartment.id, { onDelete: "restrict" }),
    role: text("role", { enum: ["member", "leader", "other"] }).notNull().default("member"),
    status: text("status", { enum: ["active", "left"] }).notNull().default("active"),
    startDate: date("start_date").notNull().default(sql`current_date`),
    endDate: date("end_date"),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [
    // Several departments at once, but each only once.
    uniqueIndex("department_membership_one_active").on(t.studentId, t.departmentId).where(sql`${t.status} = 'active'`),
    index("department_membership_department_idx").on(t.departmentId),
    check("department_membership_closed", sql`(${t.status} = 'active') = (${t.endDate} is null)`),
  ],
);

/* ───────────────────── Teachers, timetable and sessions ───────────────────── */

/**
 * What a teacher, a timetable entry or a session belongs to: exactly one class,
 * hymn group, Abinet level, Abinet group or department.
 */
const targetColumns = () => ({
  sectionId: uuid("section_id").references(() => section.id, { onDelete: "cascade" }),
  hymnGroupId: uuid("hymn_group_id").references(() => hymnGroup.id, { onDelete: "cascade" }),
  abinetLevelId: uuid("abinet_level_id").references(() => abinetLevel.id, { onDelete: "cascade" }),
  abinetGroupId: uuid("abinet_group_id").references(() => abinetGroup.id, { onDelete: "cascade" }),
  departmentId: uuid("department_id").references(() => serviceDepartment.id, { onDelete: "cascade" }),
});
type TargetCols = Record<"sectionId" | "hymnGroupId" | "abinetLevelId" | "abinetGroupId" | "departmentId", AnyPgColumn>;
const oneTarget = (t: TargetCols) =>
  sql`num_nonnulls(${t.sectionId}, ${t.hymnGroupId}, ${t.abinetLevelId}, ${t.abinetGroupId}, ${t.departmentId}) = 1`;

export const teacherAssignment = pgTable(
  "teacher_assignment",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    teacherId: text("teacher_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    ...targetColumns(),
    role: text("role", { enum: ["lead", "assistant"] }).notNull().default("lead"),
    status: text("status", { enum: ["active", "ended"] }).notNull().default("active"),
    startDate: date("start_date").notNull().default(sql`current_date`),
    endDate: date("end_date"),
    createdAt: createdAt(),
  },
  (t) => [
    index("teacher_assignment_teacher_idx").on(t.teacherId, t.status),
    check("teacher_assignment_target", oneTarget(t)),
    check("teacher_assignment_no_department", sql`${t.departmentId} is null`),
  ],
);

/** A recurring day, time and place. */
export const scheduleEntry = pgTable(
  "schedule_entry",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ...targetColumns(),
    /** 0 = Sunday … 6 = Saturday */
    dayOfWeek: integer("day_of_week").notNull(),
    startTime: time("start_time").notNull(),
    endTime: time("end_time").notNull(),
    place: text("place").notNull(),
    startDate: date("start_date").notNull(),
    endDate: date("end_date"),
    status: text("status", { enum: ["active", "ended"] }).notNull().default("active"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("schedule_entry_day_idx").on(t.dayOfWeek, t.status),
    check("schedule_entry_target", oneTarget(t)),
    check("schedule_entry_day", sql`${t.dayOfWeek} between 0 and 6`),
    check("schedule_entry_times", sql`${t.endTime} > ${t.startTime}`),
  ],
);

/** One dated meeting. Usually made from a timetable entry; scheduleEntryId is empty for an extra one. */
export const activitySession = pgTable(
  "activity_session",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    scheduleEntryId: uuid("schedule_entry_id").references(() => scheduleEntry.id, { onDelete: "set null" }),
    ...targetColumns(),
    date: date("date").notNull(),
    startTime: time("start_time"),
    endTime: time("end_time"),
    place: text("place"),
    status: text("status", { enum: ["scheduled", "held", "cancelled"] }).notNull().default("scheduled"),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("activity_session_entry_date_uq").on(t.scheduleEntryId, t.date),
    index("activity_session_date_idx").on(t.date),
    index("activity_session_section_idx").on(t.sectionId, t.date),
    check("activity_session_target", oneTarget(t)),
  ],
);

/* ─────────────────────────── Awards and shared materials ─────────────────────────── */

export const award = pgTable(
  "award",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    studentId: text("student_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    category: text("category", { enum: ["result", "attendance", "hymn", "abinet", "service", "other"] }).notNull(),
    title: text("title").notNull(),
    titleAm: text("title_am"),
    reason: text("reason").notNull(),
    reasonAm: text("reason_am"),
    awardedOn: date("awarded_on").notNull(),
    /** The department that gave a service award, so each department sees only its own. */
    departmentId: uuid("department_id").references(() => serviceDepartment.id, { onDelete: "set null" }),
    givenBy: text("given_by").references(() => user.id, { onDelete: "set null" }),
    status: text("status", { enum: ["active", "withdrawn"] }).notNull().default("active"),
    createdAt: createdAt(),
  },
  (t) => [index("award_student_idx").on(t.studentId)],
);

/** A file or link shared with an audience (course materials stay with their course). */
export const sharedMaterial = pgTable(
  "shared_material",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    titleAm: text("title_am"),
    description: text("description"),
    descriptionAm: text("description_am"),
    url: text("url"),
    filePath: text("file_path"),
    fileName: text("file_name"),
    /** No target at all = every student. */
    ...audienceColumns(),
    status: unitStatus(),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [
    check(
      "shared_material_one_target",
      sql`num_nonnulls(${t.levelId}, ${t.sectionId}, ${t.hymnGroupId}, ${t.abinetLevelId}, ${t.departmentId}) <= 1`,
    ),
    check("shared_material_content", sql`${t.url} is not null or ${t.filePath} is not null`),
  ],
);

/* ───────────────── Showcase: servants, history, gallery ───────────────── */

const publication = () => text("status", { enum: ["draft", "published", "archived"] }).notNull().default("draft");
const showcaseColumns = () => ({
  sortOrder: integer("sort_order").notNull().default(0),
  featured: boolean("featured").notNull().default(false),
  status: publication(),
  /** Placeholder text or photo from the seed, labelled as a sample wherever it appears. */
  isSample: boolean("is_sample").notNull().default(false),
  createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** How the servants page is grouped: merigetas, priests, deacons … The church names and orders them. */
export const servantGroup = pgTable("servant_group", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  nameAm: text("name_am"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** Honours a servant of the church. A display record: never a login, never created automatically. */
export const servantProfile = pgTable(
  "servant_profile",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    nameAm: text("name_am"),
    photo: text("photo"),
    groupId: uuid("group_id").references(() => servantGroup.id, { onDelete: "set null" }),
    /** This person's own title, e.g. "Head deacon" or "Choir leader". */
    role: text("role").notNull(),
    roleAm: text("role_am"),
    departmentId: uuid("department_id").references(() => serviceDepartment.id, { onDelete: "set null" }),
    standing: text("standing", { enum: ["current", "former", "memorial"] }).notNull().default("current"),
    startYear: integer("start_year"),
    endYear: integer("end_year"),
    bioAm: text("bio_am"),
    bioEn: text("bio_en"),
    quoteAm: text("quote_am"),
    quoteEn: text("quote_en"),
    consent: boolean("consent").notNull().default(false),
    consentNote: text("consent_note"),
    linkedUserId: text("linked_user_id").references(() => user.id, { onDelete: "set null" }),
    ...showcaseColumns(),
  },
  (t) => [
    index("servant_profile_status_idx").on(t.status, t.sortOrder),
    check("servant_profile_consent", sql`${t.status} <> 'published' or ${t.consent}`),
  ],
);

export const historyEvent = pgTable(
  "history_event",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    titleAm: text("title_am"),
    titleEn: text("title_en"),
    /** As the church tells it, e.g. "1985 ዓ.ም." or "Meskerem 17, 1990". */
    dateLabel: text("date_label").notNull(),
    /** The same for English pages; without it dateLabel is shown. */
    dateLabelEn: text("date_label_en"),
    /** Gregorian year, for the order of the timeline. */
    year: integer("year").notNull(),
    descriptionAm: text("description_am"),
    descriptionEn: text("description_en"),
    category: text("category", { enum: ["founding", "milestone", "building", "program", "feast", "other"] }).notNull().default("milestone"),
    photo: text("photo"),
    ...showcaseColumns(),
  },
  (t) => [
    index("history_event_status_idx").on(t.status, t.year),
    check("history_event_title", sql`${t.titleAm} is not null or ${t.titleEn} is not null`),
  ],
);

export const galleryAlbum = pgTable(
  "gallery_album",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    titleAm: text("title_am"),
    titleEn: text("title_en"),
    descriptionAm: text("description_am"),
    descriptionEn: text("description_en"),
    eventDate: date("event_date"),
    category: text("category", { enum: ["service", "feast", "class", "hymn", "abinet", "department", "historical", "other"] }).notNull().default("other"),
    departmentId: uuid("department_id").references(() => serviceDepartment.id, { onDelete: "set null" }),
    ...showcaseColumns(),
  },
  (t) => [
    index("gallery_album_status_idx").on(t.status, t.sortOrder),
    check("gallery_album_title", sql`${t.titleAm} is not null or ${t.titleEn} is not null`),
  ],
);

export const galleryPhoto = pgTable(
  "gallery_photo",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    albumId: uuid("album_id")
      .notNull()
      .references(() => galleryAlbum.id, { onDelete: "cascade" }),
    historyEventId: uuid("history_event_id").references(() => historyEvent.id, { onDelete: "set null" }),
    servantId: uuid("servant_id").references(() => servantProfile.id, { onDelete: "set null" }),
    image: text("image").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    captionAm: text("caption_am"),
    captionEn: text("caption_en"),
    altAm: text("alt_am"),
    altEn: text("alt_en"),
    takenOn: date("taken_on"),
    consent: boolean("consent").notNull().default(false),
    /** An identifiable child is in the photo: guardian consent is needed as well. */
    showsMinor: boolean("shows_minor").notNull().default(false),
    guardianConsent: boolean("guardian_consent").notNull().default(false),
    uploadedBy: text("uploaded_by").references(() => user.id, { onDelete: "set null" }),
    ...showcaseColumns(),
  },
  (t) => [
    index("gallery_photo_album_idx").on(t.albumId, t.sortOrder),
    check("gallery_photo_consent", sql`${t.status} <> 'published' or (${t.consent} and (not ${t.showsMinor} or ${t.guardianConsent}))`),
  ],
);

/* ─────────────────────────────── Audit ─────────────────────────────── */

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    before: jsonb("before"),
    after: jsonb("after"),
    createdAt: createdAt(),
  },
  (t) => [index("audit_created_idx").on(t.createdAt), index("audit_entity_idx").on(t.entity, t.entityId)],
);

/* ─────────────────────────────── Relations ─────────────────────────────── */

export const sectionRelations = relations(section, ({ one, many }) => ({
  academicYear: one(academicYear, { fields: [section.academicYearId], references: [academicYear.id] }),
  level: one(level, { fields: [section.levelId], references: [level.id] }),
  homeroomTeacher: one(user, { fields: [section.homeroomTeacherId], references: [user.id] }),
  courses: many(course),
  enrollments: many(enrollment),
}));

export const courseRelations = relations(course, ({ one, many }) => ({
  section: one(section, { fields: [course.sectionId], references: [section.id] }),
  subject: one(subject, { fields: [course.subjectId], references: [subject.id] }),
  teacher: one(user, { fields: [course.teacherId], references: [user.id] }),
  materials: many(material),
  assignments: many(assignment),
}));

export const enrollmentRelations = relations(enrollment, ({ one }) => ({
  student: one(user, { fields: [enrollment.studentId], references: [user.id] }),
  section: one(section, { fields: [enrollment.sectionId], references: [section.id] }),
}));

export const onlineCourseRelations = relations(onlineCourse, ({ many }) => ({
  lessons: many(onlineLesson),
}));

export const onlineLessonRelations = relations(onlineLesson, ({ one }) => ({
  course: one(onlineCourse, { fields: [onlineLesson.courseId], references: [onlineCourse.id] }),
}));

export const termRelations = relations(term, ({ one }) => ({
  academicYear: one(academicYear, { fields: [term.academicYearId], references: [academicYear.id] }),
}));

export const gradeBandRelations = relations(gradeBand, ({ one }) => ({
  scale: one(gradingScale, { fields: [gradeBand.scaleId], references: [gradingScale.id] }),
}));

export const gradingScaleRelations = relations(gradingScale, ({ many }) => ({
  bands: many(gradeBand),
}));


export const blogPostRelations = relations(blogPost, ({ one }) => ({
  category: one(blogCategory, { fields: [blogPost.categoryId], references: [blogCategory.id] }),
  author: one(user, { fields: [blogPost.authorId], references: [user.id] }),
}));
