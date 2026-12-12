/**
 * Demo school data, so the dashboards, charts and gradebooks have something to
 * show: classes, students, attendance, assignments, marks and published grades.
 *
 *   pnpm db:seed:demo            # add it (does nothing if it is already there)
 *   pnpm db:seed:demo --remove   # delete all of it
 *
 * Everything is recognisable: demo people have an @demo.local address and
 * "(Demo)" after their name, demo classes end in "(demo)". Demo people have no
 * password, so nobody can sign in as them. The test logins teacher1 and
 * student1 are given classes too; their address is also @demo.local, so
 * --remove deletes them as well.
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { count, eq, inArray, like } from "drizzle-orm";
import { db, schema } from "../src/db";
import { computeResults, loadRules } from "../src/lib/grading";

const DOMAIN = "@demo.local";
const TAG = "(demo)";

/** Repeatable randomness, so every run gives the same school. */
let seed = 20190403;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

const FIRST: [string, string][] = [
  ["Abel", "አቤል"], ["Bethlehem", "ቤተልሔም"], ["Dawit", "ዳዊት"], ["Eden", "ኤደን"], ["Elias", "ኤልያስ"], ["Feven", "ፌቨን"],
  ["Gelila", "ገሊላ"], ["Hanna", "ሐና"], ["Henok", "ሄኖክ"], ["Kaleb", "ካሌብ"], ["Kidist", "ቅድስት"], ["Liya", "ሊያ"],
  ["Lukas", "ሉቃስ"], ["Mahlet", "ማኅሌት"], ["Maryamawit", "ማርያማዊት"], ["Meron", "ሜሮን"], ["Mikias", "ሚክያስ"], ["Nahom", "ናሆም"],
  ["Natnael", "ናትናኤል"], ["Rahel", "ራሔል"], ["Ruth", "ሩት"], ["Samuel", "ሳሙኤል"], ["Sara", "ሣራ"], ["Selam", "ሰላም"],
  ["Tsion", "ጽዮን"], ["Yared", "ያሬድ"], ["Yohannes", "ዮሐንስ"], ["Yonas", "ዮናስ"],
];
const LAST: [string, string][] = [
  ["Abebe", "አበበ"], ["Alemu", "ዓለሙ"], ["Bekele", "በቀለ"], ["Desta", "ደስታ"], ["Girma", "ግርማ"], ["Haile", "ኃይሌ"], ["Kebede", "ከበደ"],
  ["Tadesse", "ታደሰ"], ["Tesfaye", "ተስፋዬ"], ["Worku", "ወርቁ"], ["Tilahun", "ጥላሁን"],
];

/** level = position in the level list; attend / skill = class averages. */
const CLASSES = [
  { level: 0, name: "A", size: 14, attend: 0.93, skill: 0.84, subjects: ["SCR", "ZEM"] },
  { level: 0, name: "B", size: 11, attend: 0.86, skill: 0.78, subjects: ["SCR", "SAI"] },
  { level: 1, name: "A", size: 16, attend: 0.9, skill: 0.76, subjects: ["SCR", "DOC", "GEZ"] },
  { level: 1, name: "B", size: 13, attend: 0.79, skill: 0.69, subjects: ["SCR", "HIS", "ZEM"] },
  { level: 2, name: "A", size: 17, attend: 0.84, skill: 0.74, subjects: ["DOC", "GEZ", "HIS", "ZEM"] },
  { level: 3, name: "A", size: 9, attend: 0.74, skill: 0.81, subjects: ["DOC", "HIS"] },
];
const TASKS: Record<string, [string, string][]> = {
  SCR: [["The Good Shepherd", "Read Psalm 23 and write what each verse means to you."], ["The parable of the sower", "Read Matthew 13:1-23 and describe the four kinds of soil."], ["Prophecies of the birth of Christ", "Find three prophecies in Isaiah and copy them into your notebook."]],
  DOC: [["The Holy Trinity", "Explain in your own words what the Creed says about the Father, the Son and the Holy Spirit."], ["The five pillars of mystery", "List the five pillars of mystery and write one sentence on each."], ["Why we fast", "Write half a page on prayer, fasting and almsgiving."]],
  HIS: [["St. Frumentius", "Write a short account of how the faith reached Aksum."], ["The Nine Saints", "Choose one of the Nine Saints and tell his story."], ["Lalibela", "Describe the rock-hewn churches and why they were built."]],
  GEZ: [["The alphabet", "Write the first two rows of the alphabet and practise reading them aloud."], ["Greetings", "Learn the liturgical greetings and their answers."], ["Reading practice", "Read the opening of the Our Father in Ge'ez."]],
  ZEM: [["St. Yared", "Write about the three modes: Ge'ez, Izil and Ararat."], ["Hymn practice", "Learn the hymn taught in class and be ready to sing it."], ["Instruments of praise", "Explain the meaning of the drum, the sistrum and the prayer staff."]],
  SAI: [["Our patron saint", "Tell the story of Abune Gebre Menfes Kidus in your own words."], ["St. George", "Draw the icon of St. George and explain it."], ["St. Mary", "Write down three feasts of our Lady and their dates."]],
};
const FEEDBACK = ["Well done. Keep going.", "Good work. Add a verse to support your answer.", "Clear and careful work.", "A good start. Please read the lesson again."];

const iso = (d: Date) => d.toISOString().slice(0, 10);
async function chunks<T>(rows: T[], insert: (part: T[]) => Promise<unknown>) {
  for (let i = 0; i < rows.length; i += 400) await insert(rows.slice(i, i + 400));
}

async function remove() {
  const sections = await db.delete(schema.section).where(like(schema.section.name, `%${TAG}`)).returning({ id: schema.section.id });
  const people = await db.delete(schema.user).where(like(schema.user.email, `%${DOMAIN}`)).returning({ id: schema.user.id });
  console.log(`Removed ${sections.length} demo classes and ${people.length} demo people.`);
}

async function add() {
  const [{ n }] = await db.select({ n: count() }).from(schema.section).where(like(schema.section.name, `%${TAG}`));
  if (n > 0) return console.log("Demo data is already there. Use --remove first to rebuild it.");
  const [year] = await db.select().from(schema.academicYear).where(eq(schema.academicYear.isCurrent, true)).limit(1);
  if (!year) throw new Error("No current academic year. Run pnpm db:seed first.");
  const terms = await db.select().from(schema.term).where(eq(schema.term.academicYearId, year.id)).orderBy(schema.term.sortOrder);
  const levels = await db.select().from(schema.level).orderBy(schema.level.sortOrder);
  const subjects = new Map((await db.select().from(schema.subject)).map((s) => [s.code, s.id]));
  const cats = await db.select().from(schema.assessmentCategory).orderBy(schema.assessmentCategory.sortOrder);
  const real = new Map(
    (await db.select({ id: schema.user.id, u: schema.user.username }).from(schema.user).where(inArray(schema.user.username, ["teacher1", "student1"]))).map((r) => [r.u, r.id]),
  );
  if (!terms.length || levels.length < 4 || cats.length < 3) throw new Error("Academic structure is incomplete. Run pnpm db:seed first.");
  const term = terms[0];

  // ── People ──
  type Person = typeof schema.user.$inferInsert;
  let k = 0;
  const person = (role: "teacher" | "student"): Person => {
    const i = k++;
    const [f, fa] = FIRST[i % FIRST.length];
    const [l, la] = LAST[(i * 3 + Math.floor(i / FIRST.length)) % LAST.length];
    const username = `demo.${role}${i}`;
    return {
      id: randomUUID(), name: `${f} ${l} (Demo)`, nameAm: `${fa} ${la} (ሙከራ)`, email: `${username}${DOMAIN}`, emailVerified: false,
      username, displayUsername: username, role, mustChangePassword: true,
    };
  };
  const teachers = Array.from({ length: 4 }, () => person("teacher"));
  const rosters = CLASSES.map((c) => Array.from({ length: c.size }, () => person("student")));
  await chunks([...teachers, ...rosters.flat()], (p) => db.insert(schema.user).values(p));
  const teacherIds = [real.get("teacher1") ?? teachers[0].id!, ...teachers.map((t) => t.id!)];

  // ── Sundays from the start of the year until today ──
  const today = new Date(Date.now() + 3 * 36e5);
  const sundays: string[] = [];
  for (const d = new Date(`${year.startDate}T12:00:00Z`); d <= today; d.setUTCDate(d.getUTCDate() + 1)) if (d.getUTCDay() === 0) sundays.push(iso(d));
  const daysAgo = (x: number) => new Date(Date.now() - x * 864e5);

  const rules = await loadRules();
  let turn = 0;
  for (const [ci, c] of CLASSES.entries()) {
    const youth = c.level === 2;
    const [section] = await db
      .insert(schema.section)
      .values({ academicYearId: year.id, levelId: levels[c.level].id, name: `${c.name} ${TAG}`, homeroomTeacherId: teacherIds[youth ? 0 : (ci % 4) + 1], capacity: 25 })
      .returning();
    const students = rosters[ci].map((s) => ({ id: s.id!, name: s.name, ability: clamp(c.skill + (rnd() + rnd() - 1) * 0.28, 0.35, 0.99), shows: clamp(c.attend + (rnd() + rnd() - 1) * 0.2, 0.4, 1) }));
    const me = real.get("student1");
    if (youth && me) students.push({ id: me, name: "Test Student", ability: 0.86, shows: 0.92 });
    await db.insert(schema.enrollment).values(students.map((s) => ({ studentId: s.id, sectionId: section.id })));

    await chunks(
      sundays.flatMap((date) =>
        students.map((s) => {
          const r = rnd();
          const status = r < s.shows - 0.06 ? ("present" as const) : r < s.shows ? ("late" as const) : rnd() < 0.3 ? ("excused" as const) : ("absent" as const);
          return { sectionId: section.id, studentId: s.id, date, status, recordedBy: section.homeroomTeacherId };
        }),
      ),
      (p) => db.insert(schema.attendance).values(p),
    );

    for (const code of c.subjects) {
      const subjectId = subjects.get(code);
      if (!subjectId) continue;
      const teacherId = teacherIds[youth && code !== "ZEM" ? 0 : (turn++ % 4) + 1];
      const [course] = await db.insert(schema.course).values({ sectionId: section.id, subjectId, teacherId, description: "Sample class with demo data." }).returning();
      const hard = (rnd() - 0.5) * 0.12;
      const scoreOf = (ability: number, max: number) => String(clamp(Math.round((ability + hard + (rnd() - 0.5) * 0.2) * max * 2) / 2, 0, max));

      // Three marked assignments, two quizzes and the mid-term in the gradebook
      const columns = await db
        .insert(schema.assessment)
        .values([
          ...TASKS[code].map(([name], i) => ({ courseId: course.id, termId: term.id, categoryId: cats[0].id, name, maxMarks: "10", heldOn: iso(daysAgo(60 - i * 20)) })),
          ...[1, 2].map((i) => ({ courseId: course.id, termId: term.id, categoryId: cats[1].id, name: `Quiz ${i}`, maxMarks: "10", heldOn: iso(daysAgo(62 - i * 20)) })),
          { courseId: course.id, termId: term.id, categoryId: cats[2].id, name: "Mid-term exam", maxMarks: "30", heldOn: iso(daysAgo(27)) },
        ])
        .returning();
      const work = await db
        .insert(schema.assignment)
        .values([
          ...TASKS[code].map(([title, instructions], i) => ({ courseId: course.id, title, instructions, dueAt: daysAgo(60 - i * 20), maxScore: "10", assessmentId: columns[i].id, createdAt: daysAgo(70 - i * 20) })),
          { courseId: course.id, title: "Reflection for the Fast of the Prophets", instructions: "Read Isaiah 9:1-7 and write what hope means to you.", dueAt: daysAgo(-9), maxScore: "10", assessmentId: null, createdAt: daysAgo(3) },
        ])
        .returning();

      const marks: (typeof schema.mark.$inferInsert)[] = [];
      const subs: (typeof schema.submission.$inferInsert)[] = [];
      for (const s of students) {
        work.forEach((w, i) => {
          const open = i === 3; // the newest one: some have handed it in, none is marked yet
          if (rnd() > (open ? 0.4 : clamp(s.shows + 0.06, 0, 0.98))) return;
          const score = open ? null : scoreOf(s.ability, 10);
          const submittedAt = open ? daysAgo(rnd() * 2) : new Date(w.dueAt!.getTime() - rnd() * 4 * 864e5);
          subs.push({
            assignmentId: w.id, studentId: s.id, text: "Sample answer (demo).", submittedAt, score,
            feedback: score === null ? null : FEEDBACK[Math.floor(rnd() * FEEDBACK.length)], gradedAt: score === null ? null : new Date(w.dueAt!.getTime() + 2 * 864e5),
          });
          if (score !== null) marks.push({ assessmentId: columns[i].id, studentId: s.id, score, updatedBy: teacherId });
        });
        for (const col of columns.slice(3)) marks.push({ assessmentId: col.id, studentId: s.id, score: scoreOf(s.ability, Number(col.maxMarks)), updatedBy: teacherId });
      }
      await chunks(subs, (p) => db.insert(schema.submission).values(p));
      await chunks(marks, (p) => db.insert(schema.mark).values(p));

      await db.insert(schema.material).values({
        courseId: course.id, topic: "Getting started", title: "Bible reading for this month", kind: "link",
        url: "https://www.biblegateway.com/passage/?search=Isaiah%209&version=KJV", description: "Read the chapter before class.", createdBy: teacherId,
      });
      const { rows } = await computeResults(course.id, term.id, students, rules);
      await db.insert(schema.gradePublication).values({ courseId: course.id, termId: term.id, rules, rows, publishedBy: teacherId });

      if (youth && code === "DOC") {
        const [quiz] = await db
          .insert(schema.quiz)
          .values({ courseId: course.id, title: "The Fast of the Prophets", description: "A short practice quiz.", opensAt: daysAgo(2), closesAt: daysAgo(-25), timeLimitMinutes: 15, published: true })
          .returning();
        await db.insert(schema.quizQuestion).values([
          { quizId: quiz.id, sortOrder: 1, type: "single", prompt: "Which feast comes at the end of the Fast of the Prophets?", options: ["Genna (Christmas)", "Timkat", "Meskel", "Fasika"], correct: [0] },
          { quizId: quiz.id, sortOrder: 2, type: "true_false", prompt: "Fasting should be joined to prayer and to mercy.", options: ["True", "False"], correct: [0] },
          { quizId: quiz.id, sortOrder: 3, type: "single", prompt: "Which prophet wrote: \"For unto us a child is born\"?", options: ["Jonah", "Isaiah", "Daniel", "Amos"], correct: [1] },
        ]);
      }
      if (youth && code === "GEZ") {
        await db.insert(schema.announcement).values({
          titleEn: "Bring your Ge'ez notebook on Sunday", titleAm: "እሁድ የግእዝ ደብተራችሁን ይዛችሁ ኑ",
          bodyEn: "We will practise reading aloud together.", bodyAm: "በአንድነት የንባብ ልምምድ እናደርጋለን።", audience: "students", courseId: course.id, authorId: teacherId,
        });
      }
    }
    console.log(`  ${levels[c.level].name} ${c.name}: ${students.length} students, ${c.subjects.length} courses`);
  }
  console.log(`Demo data added (${sundays.length} Sundays of attendance). Remove it with: pnpm db:seed:demo --remove`);
}

(process.argv.includes("--remove") ? remove() : add())
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
