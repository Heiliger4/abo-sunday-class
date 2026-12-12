import { relations } from "drizzle-orm";
import {
  bigint,
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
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
    pinned: boolean("pinned").notNull().default(false),
    eventDate: date("event_date"),
    authorId: text("author_id").references(() => user.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("announcement_audience_idx").on(t.audience, t.createdAt)],
);

/* ──────────────────────────── Academic structure ──────────────────────────── */

export const academicYear = pgTable("academic_year", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  isCurrent: boolean("is_current").notNull().default(false),
  createdAt: createdAt(),
});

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

/** Grade / level, e.g. "Children", "Youth", "Grade 1". */
export const level = pgTable("level", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  nameAm: text("name_am"),
  description: text("description"),
  sortOrder: integer("sort_order").notNull().default(0),
});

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
  },
  (t) => [index("section_year_idx").on(t.academicYearId)],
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

export const enrollment = pgTable(
  "enrollment",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    studentId: text("student_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    sectionId: uuid("section_id")
      .notNull()
      .references(() => section.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("active"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("enrollment_uq").on(t.studentId, t.sectionId),
    index("enrollment_section_idx").on(t.sectionId),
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
  (t) => [uniqueIndex("mark_uq").on(t.assessmentId, t.studentId)],
);

export type GradeSnapshotRow = {
  studentId: string;
  studentName: string;
  percent: number;
  letter: string;
  remark: string | null;
  passed: boolean;
  breakdown: { category: string; weight: number; percent: number }[];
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

export const attendance = pgTable(
  "attendance",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sectionId: uuid("section_id")
      .notNull()
      .references(() => section.id, { onDelete: "cascade" }),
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
    uniqueIndex("attendance_uq").on(t.sectionId, t.date, t.studentId),
    index("attendance_student_idx").on(t.studentId),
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
