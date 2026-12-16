/**
 * Demo school data, so the dashboards, charts and gradebooks have something to
 * show: classes, students, attendance, assignments, marks and published grades.
 *
 *   pnpm db:seed:demo            # add it (does nothing if it is already there)
 *   pnpm db:seed:demo --logins   # also give the demo admins, a teacher and a student a password (local database only)
 *   pnpm db:seed:demo --remove   # delete all of it
 *
 * Everything is recognisable: demo people have an @demo.local address and
 * "(Demo)" after their name, demo classes, years and places end in "(demo)", and
 * demo servants, history and albums are marked "Sample" in the content desk (local database only). Demo people have no
 * password, so nobody can sign in as them. The test logins teacher1 and
 * student1 are given classes too; their address is also @demo.local, so
 * --remove deletes them as well.
 */
import "dotenv/config";
import { randomBytes, randomUUID } from "node:crypto";
import { and, count, eq, inArray, like } from "drizzle-orm";
import { db, schema } from "../src/db";
import { auth } from "../src/lib/auth";
import { GALLERY } from "../src/lib/gallery";
import { ALBUMS, AWARDS, GROUP_ORDER, HISTORY, MATERIALS, NOTICES, SERVANTS } from "./sample-content";
import { computeResults } from "../src/lib/grading";

const DOMAIN = "@demo.local";
const LOCAL = ["localhost", "127.0.0.1", "::1"].includes(new URL(process.env.DATABASE_URL ?? "postgresql://x").hostname);
/**
 * How --remove finds demo classes, places and notices. On a shared database it can be
 * read by everyone; on a local one it is an invisible character, so the pages look real.
 */
const TAG = LOCAL ? "\u2060" : "(demo)";
const WHO: [string, string] = LOCAL ? ["", ""] : [" (Demo)", " (ሙከራ)"];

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
const GIRLS = new Set(["Bethlehem", "Eden", "Feven", "Gelila", "Hanna", "Kidist", "Liya", "Mahlet", "Maryamawit", "Meron", "Rahel", "Ruth", "Sara", "Selam", "Tsion"]);
const LAST: [string, string][] = [
  ["Abebe", "አበበ"], ["Alemu", "ዓለሙ"], ["Bekele", "በቀለ"], ["Desta", "ደስታ"], ["Girma", "ግርማ"], ["Haile", "ኃይሌ"], ["Kebede", "ከበደ"],
  ["Tadesse", "ታደሰ"], ["Tesfaye", "ተስፋዬ"], ["Worku", "ወርቁ"], ["Tilahun", "ጥላሁን"],
];

/** attend / skill = class averages. Every grade has a class; some have two. */
const CLASSES = [
  { grade: 1, name: "A", size: 14, attend: 0.93, skill: 0.84, subjects: ["SCR", "ZEM"] },
  { grade: 1, name: "B", size: 11, attend: 0.86, skill: 0.78, subjects: ["SCR", "SAI"] },
  { grade: 2, name: "A", size: 12, attend: 0.9, skill: 0.8, subjects: ["SCR"] },
  { grade: 3, name: "A", size: 10, attend: 0.88, skill: 0.72, subjects: ["SCR"] },
  { grade: 4, name: "A", size: 11, attend: 0.83, skill: 0.75, subjects: ["SAI"] },
  { grade: 5, name: "A", size: 16, attend: 0.9, skill: 0.76, subjects: ["SCR", "DOC", "GEZ"] },
  { grade: 5, name: "B", size: 13, attend: 0.79, skill: 0.69, subjects: ["SCR", "HIS", "ZEM"] },
  { grade: 6, name: "A", size: 12, attend: 0.85, skill: 0.7, subjects: ["DOC"] },
  { grade: 7, name: "A", size: 10, attend: 0.81, skill: 0.73, subjects: ["HIS"] },
  { grade: 8, name: "A", size: 9, attend: 0.77, skill: 0.66, subjects: ["GEZ"] },
  { grade: 9, name: "A", size: 17, attend: 0.84, skill: 0.74, subjects: ["DOC", "GEZ", "HIS", "ZEM"] },
  { grade: 10, name: "A", size: 9, attend: 0.8, skill: 0.71, subjects: ["DOC"] },
  { grade: 11, name: "A", size: 8, attend: 0.76, skill: 0.6, subjects: ["HIS"] },
  { grade: 12, name: "A", size: 9, attend: 0.74, skill: 0.81, subjects: ["DOC", "HIS"] },
];
/** The class of the test logins teacher1 and student1. */
const SHOW_GRADE = 9;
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

/** A weekly timetable entry. */
async function schedule(target: Partial<typeof schema.scheduleEntry.$inferInsert>, dayOfWeek: number, startTime: string, endTime: string, place: string, startDate: string) {
  // Classes already have their past sessions above; from today on the timetable takes over.
  const from = target.sectionId ? iso(new Date(Date.now() + 3 * 36e5)) : startDate;
  const [e] = await db.insert(schema.scheduleEntry).values({ ...target, dayOfWeek, startTime, endTime, place, startDate: from }).returning();
  return e;
}

/** Hymn groups, Abinet levels, departments, their admins and teachers, awards, notices and the sample showcase. */
async function addPillars(year: { id: string; startDate: string; endDate: string }, rosters: (typeof schema.user.$inferInsert)[][], teacherIds: string[], student1: string | undefined, sundays: string[]) {
  const [hymns, abinets, deps] = await Promise.all([
    db.select().from(schema.hymnGroup).where(eq(schema.hymnGroup.status, "active")).orderBy(schema.hymnGroup.sortOrder),
    db.select().from(schema.abinetLevel).where(eq(schema.abinetLevel.status, "active")).orderBy(schema.abinetLevel.sortOrder),
    db.select().from(schema.serviceDepartment).where(eq(schema.serviceDepartment.status, "active")).orderBy(schema.serviceDepartment.sortOrder),
  ]);
  if (!hymns.length || !abinets.length || !deps.length) throw new Error("Hymn groups, Abinet levels or departments are missing. Run pnpm db:seed first.");
  const since = year.startDate;
  const everyone = rosters.flatMap((list, ci) => list.map((s) => ({ id: s.id!, grade: CLASSES[ci].grade })));
  if (student1) everyone.unshift({ id: student1, grade: SHOW_GRADE });

  // ── Members. A few students have a gap, so the "missing placement" lists have something to show. ──
  const inGroup = new Map<string, string[]>();
  const put = (key: string, id: string) => inGroup.set(key, [...(inGroup.get(key) ?? []), id]);
  const hymnRows: (typeof schema.hymnMembership.$inferInsert)[] = [];
  const abinetRows: (typeof schema.abinetPlacement.$inferInsert)[] = [];
  const depRows: (typeof schema.departmentMembership.$inferInsert)[] = [];
  everyone.forEach(({ id, grade }, i) => {
    const always = i < 8; // the first ones are active everywhere
    if (always || rnd() < 0.93) {
      const want = grade <= 6 ? "children" : grade <= 9 ? "central" : "youth";
      const g = hymns.find((h) => h.category === want) ?? hymns[0];
      hymnRows.push({ studentId: id, hymnGroupId: g.id, startDate: since });
      put(`h${g.id}`, id);
    }
    if (always || rnd() < 0.88) {
      const n = Math.min(abinets.length - 1, Math.floor((grade - 1) / 3) + (rnd() < 0.3 ? 1 : 0));
      // Some have already moved up once: history to look at.
      if (n > 0 && rnd() < 0.3) abinetRows.push({ studentId: id, abinetLevelId: abinets[n - 1].id, startDate: since, endDate: sundays[0] ?? since, status: "advanced" });
      abinetRows.push({ studentId: id, abinetLevelId: abinets[n].id, startDate: since });
      put(`a${abinets[n].id}`, id);
    }
    if (always || (grade >= 5 && rnd() < 0.75)) {
      const first = i % deps.length;
      for (const [k, d] of [first, (first + 3) % deps.length].entries()) {
        if (k === 1 && !always && rnd() > 0.25) continue;
        depRows.push({ studentId: id, departmentId: deps[d].id, startDate: since, role: k === 0 && i % 20 === 0 ? "leader" : "member" });
      }
    }
  });
  await chunks(hymnRows, (p) => db.insert(schema.hymnMembership).values(p).onConflictDoNothing());
  await chunks(abinetRows, (p) => db.insert(schema.abinetPlacement).values(p).onConflictDoNothing());
  await chunks(depRows, (p) => db.insert(schema.departmentMembership).values(p).onConflictDoNothing());

  // ── Teachers, timetables and the last weeks of attendance ──
  const run = async (target: { hymnGroupId: string } | { abinetLevelId: string }, teacherId: string, members: string[], start: string, end: string, place: string) => {
    await db.insert(schema.teacherAssignment).values({ teacherId, ...target, startDate: since });
    const entry = await schedule(target, 0, start, end, `${place} ${TAG}`, since);
    if (!sundays.length || !members.length) return;
    const sessions = await db
      .insert(schema.activitySession)
      .values(sundays.map((date) => ({ scheduleEntryId: entry.id, ...target, date, startTime: start, endTime: end, place: entry.place, status: "held" as const })))
      .returning();
    await chunks(
      sessions.flatMap((s) => members.map((studentId) => ({ sessionId: s.id, studentId, date: s.date, status: rnd() < 0.82 ? ("present" as const) : rnd() < 0.4 ? ("late" as const) : ("absent" as const), recordedBy: teacherId }))),
      (p) => db.insert(schema.attendance).values(p),
    );
  };
  for (const [i, g] of hymns.entries()) await run({ hymnGroupId: g.id }, teacherIds[i % teacherIds.length], inGroup.get(`h${g.id}`) ?? [], "11:00", "12:00", `Hymn hall ${i + 1}`);
  for (const [i, g] of abinets.entries()) await run({ abinetLevelId: g.id }, teacherIds[(i + 1) % teacherIds.length], inGroup.get(`a${g.id}`) ?? [], "14:00", "15:00", `Abinet room ${i + 1}`);
  // Departments meet on Saturdays; their last meetings have attendance as well.
  for (const [i, d] of deps.entries()) {
    const entry = await schedule({ departmentId: d.id }, 6, "15:00", "16:00", `Meeting room ${i + 1} ${TAG}`, since);
    const members = depRows.filter((x) => x.departmentId === d.id).map((x) => x.studentId);
    if (!members.length || !sundays.length) continue;
    const meetings = await db
      .insert(schema.activitySession)
      .values(sundays.map((s) => iso(new Date(Date.parse(`${s}T12:00:00Z`) - 864e5))).map((date) => ({ scheduleEntryId: entry.id, departmentId: d.id, date, startTime: "15:00", endTime: "16:00", place: entry.place, status: "held" as const })))
      .returning();
    await chunks(meetings.flatMap((m) => members.map((studentId) => ({ sessionId: m.id, studentId, date: m.date, status: rnd() < 0.8 ? ("present" as const) : rnd() < 0.5 ? ("excused" as const) : ("absent" as const) }))), (p) => db.insert(schema.attendance).values(p));
  }

  // ── One admin for each area. They have no password unless --logins is used. ──
  const admins = [
    { key: "course", name: "Course Admin", am: "የትምህርት አስተዳዳሪ", role: "course" as const },
    { key: "hymn", name: "Hymn Admin", am: "የመዝሙር አስተዳዳሪ", role: "hymn" as const },
    { key: "abinet", name: "Abinet Admin", am: "የአብነት አስተዳዳሪ", role: "abinet" as const },
    { key: "department1", name: "Department 1 Admin", am: "የክፍል 1 አስተዳዳሪ", role: "department" as const, departmentId: deps[0].id },
    { key: "department2", name: "Department 2 Admin", am: "የክፍል 2 አስተዳዳሪ", role: "department" as const, departmentId: (deps[1] ?? deps[0]).id },
    { key: "content", name: "Content Admin", am: "የይዘት አዘጋጅ", role: "content" as const },
  ];
  const ids = new Map<string, string>();
  for (const a of admins) {
    const id = randomUUID();
    ids.set(a.key, id);
    await db.insert(schema.user).values({ id, name: `${a.name}${WHO[0]}`, nameAm: `${a.am}${WHO[1]}`, email: `demo.${a.key}${DOMAIN}`, username: `demo.${a.key}`, displayUsername: `demo.${a.key}`, role: "staff" });
    await db.insert(schema.adminAssignment).values({ userId: id, role: a.role, departmentId: a.departmentId, startDate: since });
  }

  // ── Next year with empty classes, so the year-end promotion can be tried ──
  const plus = (d: string) => `${Number(d.slice(0, 4)) + 1}${d.slice(4)}`;
  const [next] = await db.insert(schema.academicYear).values({ name: `${Number(since.slice(0, 4)) + 1}/${String(Number(since.slice(2, 4)) + 2)} ${TAG}`, startDate: plus(since), endDate: plus(year.endDate) }).returning();
  const grades = (await db.select().from(schema.level)).filter((l) => l.gradeNumber);
  await db.insert(schema.section).values(grades.map((l) => ({ academicYearId: next.id, levelId: l.id, name: `A ${TAG}` })));

  // ── Awards, notices and shared materials ──
  const day = (ago: number) => iso(new Date(Date.now() - ago * 864e5));
  const grade = new Map(grades.map((l) => [l.gradeNumber, l.id]));
  const target = (to: string) => {
    const n = Number(to.slice(1));
    if (to[0] === "h") return { hymnGroupId: hymns[n % hymns.length].id };
    if (to[0] === "a" && to !== "all") return { abinetLevelId: abinets[n % abinets.length].id };
    if (to[0] === "d") return { departmentId: deps[n % deps.length].id };
    return to[0] === "g" ? { levelId: grade.get(n) } : {};
  };
  const firstDep = depRows.filter((d) => d.departmentId === deps[0].id).map((d) => d.studentId);
  await db.insert(schema.award).values(
    // The first student has every award, so one profile shows them all; others have one or two.
    AWARDS.flatMap(({ by, ...a }, k) =>
      everyone.slice(0, 24).flatMap(({ id }, i) => {
        const gets = i === 0 || i % AWARDS.length === k || (i % 7 === 0 && k === 1);
        if (!gets || (a.category === "service" && !firstDep.includes(id))) return [];
        return [{ ...a, studentId: id, awardedOn: day(3 + i * 2 + k), givenBy: ids.get(by), departmentId: a.category === "service" ? deps[0].id : null }];
      }),
    ),
  );
  await db.insert(schema.announcement).values(
    NOTICES.map((n, i) => ({ titleEn: `${n.en} ${TAG}`, titleAm: n.am, bodyEn: n.bodyEn, bodyAm: n.bodyAm, audience: "students" as const, authorId: ids.get(n.by), createdAt: new Date(Date.now() - i * 20 * 36e5), ...target(n.to) })),
  );
  await db.insert(schema.sharedMaterial).values(MATERIALS.map(({ to, title, ...m }) => ({ ...m, title: `${title} ${TAG}`, createdBy: ids.get("course"), ...target(to) })));

  // ── Showcase: invented people and events. Visitors see no mark on them, so they are only for a local
  //    database: on a real site they would pass for the church's own history. The content desk marks them. ──
  if (!LOCAL) {
    console.log("  Sample servants, history and albums skipped: they are only for a local database.");
    return;
  }
  const sample = { isSample: true, status: "published" as const };
  const groups = new Map((await db.select().from(schema.servantGroup)).map((g) => [g.sortOrder, g.id]));
  await db.insert(schema.servantProfile).values(
    SERVANTS.map(({ dep, group, ...v }, i) => ({ ...sample, ...v, groupId: groups.get(GROUP_ORDER[group]), featured: i < 4, sortOrder: i, departmentId: dep === null ? null : deps[dep % deps.length].id, consent: true, consentNote: "Sample entry, not a real person" })),
  );
  await db.insert(schema.historyEvent).values(
    HISTORY.map(({ label, en, am, ...v }, i) => ({ ...sample, ...v, dateLabel: label, dateLabelEn: String(v.year), descriptionEn: en, descriptionAm: am, sortOrder: i, featured: [0, 3, 8].includes(i) })),
  );
  const pictures = new Map(GALLERY.map((g) => [g.id, g]));
  for (const [k, { ids: photoIds, en, am, ...v }] of ALBUMS.entries()) {
    const [album] = await db.insert(schema.galleryAlbum).values({ ...sample, ...v, descriptionEn: en, descriptionAm: am, featured: k < 3, sortOrder: k }).returning();
    await db.insert(schema.galleryPhoto).values(
      photoIds.flatMap((id, i) => {
        const g = pictures.get(id);
        if (!g) return [];
        // The licences ask for the photographer's name next to the picture.
        const credit = (word: string) => (g.credit ? `. ${word}: ${g.credit.author}, ${g.credit.license}` : "");
        return [{ ...sample, featured: i === 0, albumId: album.id, image: g.src, width: g.w, height: g.h, sortOrder: i, consent: true, captionEn: g.en + credit("Photo"), captionAm: g.am + credit("ፎቶ"), altEn: g.en, altAm: g.am }];
      }),
    );
  }
}

/** Passwords for trying every role. Refused for any database that is not on this computer. */
async function addLogins(rosters: (typeof schema.user.$inferInsert)[][], teacherIds: string[]) {
  if (!LOCAL) {
    console.log("  --logins skipped: demo passwords are only for a local database.");
    return;
  }
  const password = process.env.DEMO_PASSWORD ?? randomBytes(6).toString("base64url");
  const hash = await (await auth.$context).password.hash(password);
  const show = rosters[CLASSES.findIndex((c) => c.grade === SHOW_GRADE)][0].id!;
  const staff = await db.select({ id: schema.user.id }).from(schema.user).where(and(eq(schema.user.role, "staff"), like(schema.user.email, `%${DOMAIN}`)));
  const people = await db.select({ id: schema.user.id, username: schema.user.username, name: schema.user.name }).from(schema.user).where(inArray(schema.user.id, [show, teacherIds[0], ...staff.map((s) => s.id)]));
  for (const u of people) {
    await db.insert(schema.account).values({ id: randomUUID(), accountId: u.id, providerId: "credential", userId: u.id, password: hash });
    await db.update(schema.user).set({ mustChangePassword: false }).where(eq(schema.user.id, u.id));
  }
  console.log(`\n  Demo logins (local only), password: ${password}`);
  for (const u of people) console.log(`    ${u.username!.padEnd(20)} ${u.name}`);
  console.log("");
}

async function remove() {
  for (const t of [schema.servantProfile, schema.historyEvent, schema.galleryAlbum]) await db.delete(t).where(eq(t.isSample, true));
  await db.delete(schema.activitySession).where(like(schema.activitySession.place, `%${TAG}`));
  await db.delete(schema.scheduleEntry).where(like(schema.scheduleEntry.place, `%${TAG}`));
  await db.delete(schema.announcement).where(like(schema.announcement.titleEn, `%${TAG}`));
  await db.delete(schema.sharedMaterial).where(like(schema.sharedMaterial.title, `%${TAG}`));
  const sections = await db.delete(schema.section).where(like(schema.section.name, `%${TAG}`)).returning({ id: schema.section.id });
  const people = await db.delete(schema.user).where(like(schema.user.email, `%${DOMAIN}`)).returning({ id: schema.user.id });
  await db.delete(schema.abinetGroup).where(like(schema.abinetGroup.name, `%${TAG}`));
  await db.delete(schema.academicYear).where(like(schema.academicYear.name, `%${TAG}`));
  console.log(`Removed ${sections.length} demo classes and ${people.length} demo people.`);
}

async function add() {
  const [{ n }] = await db.select({ n: count() }).from(schema.section).where(like(schema.section.name, `%${TAG}`));
  if (n > 0) return console.log("Demo data is already there. Use --remove first to rebuild it.");
  const [year] = await db.select().from(schema.academicYear).where(eq(schema.academicYear.isCurrent, true)).limit(1);
  if (!year) throw new Error("No current academic year. Run pnpm db:seed first.");
  const terms = await db.select().from(schema.term).where(eq(schema.term.academicYearId, year.id)).orderBy(schema.term.sortOrder);
  const levels = new Map((await db.select().from(schema.level)).flatMap((l) => (l.gradeNumber ? [[l.gradeNumber, l]] : [])));
  const subjects = new Map((await db.select().from(schema.subject)).map((s) => [s.code, s.id]));
  const cats = await db.select().from(schema.assessmentCategory).orderBy(schema.assessmentCategory.sortOrder);
  const real = new Map(
    (await db.select({ id: schema.user.id, u: schema.user.username }).from(schema.user).where(inArray(schema.user.username, ["teacher1", "student1"]))).map((r) => [r.u, r.id]),
  );
  if (!terms.length || levels.size < 12 || cats.length < 3) throw new Error("Academic structure is incomplete. Run pnpm db:seed first.");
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
      id: randomUUID(), name: `${f} ${l}${WHO[0]}`, nameAm: `${fa} ${la}${WHO[1]}`, email: `${username}${DOMAIN}`, emailVerified: false,
      username, displayUsername: username, role, mustChangePassword: true,
    };
  };
  const teachers = Array.from({ length: 4 }, () => person("teacher"));
  const rosters = CLASSES.map((c) => Array.from({ length: c.size }, () => person("student")));
  await chunks([...teachers, ...rosters.flat()], (p) => db.insert(schema.user).values(p));
  await db.insert(schema.teacherProfile).values(teachers.map((t) => ({ userId: t.id! })));
  await chunks(
    rosters.flatMap((list, ci) => list.map((s, i) => ({
      userId: s.id!, birthDate: `${new Date().getFullYear() - 6 - CLASSES[ci].grade}-${String((i % 12) + 1).padStart(2, "0")}-15`, gender: GIRLS.has(s.name.split(" ")[0]) ? ("female" as const) : ("male" as const),
      guardianName: `${FIRST[(i * 5 + ci) % FIRST.length][0]} ${s.name.split(" ")[1]}${WHO[0]}`, guardianRelation: ["Mother", "Father", "Grandmother", "Aunt", "Uncle"][(i + ci) % 5],
      // 0900 000 xxx: clearly not real numbers
      guardianPhone: `0900 000 ${String(ci * 20 + i).padStart(3, "0")}`, joinedOn: year.startDate,
    }))),
    (p) => db.insert(schema.studentProfile).values(p),
  );
  const teacherIds = [real.get("teacher1") ?? teachers[0].id!, ...teachers.map((t) => t.id!)];

  // ── Sundays from the start of the year until today ──
  const today = new Date(Date.now() + 3 * 36e5);
  const sundays: string[] = [];
  for (const d = new Date(`${year.startDate}T12:00:00Z`); d <= today; d.setUTCDate(d.getUTCDate() + 1)) if (d.getUTCDay() === 0) sundays.push(iso(d));
  const daysAgo = (x: number) => new Date(Date.now() - x * 864e5);

  let turn = 0;
  for (const [ci, c] of CLASSES.entries()) {
    const youth = c.grade === SHOW_GRADE;
    const level = levels.get(c.grade)!;
    const [section] = await db
      .insert(schema.section)
      .values({ academicYearId: year.id, levelId: level.id, name: `${c.name}${LOCAL ? "" : " "}${TAG}`, homeroomTeacherId: teacherIds[youth ? 0 : (ci % 4) + 1], capacity: 25 })
      .returning();
    const students = rosters[ci].map((s) => ({ id: s.id!, name: s.name, ability: clamp(c.skill + (rnd() + rnd() - 1) * 0.28, 0.35, 0.99), shows: clamp(c.attend + (rnd() + rnd() - 1) * 0.2, 0.4, 1) }));
    const me = real.get("student1");
    if (youth && me) students.push({ id: me, name: "Test Student", ability: 0.86, shows: 0.92 });
    await db
      .insert(schema.enrollment)
      .values(students.map((s) => ({ studentId: s.id, sectionId: section.id, academicYearId: year.id, startDate: year.startDate })))
      .onConflictDoNothing();
    await schedule({ sectionId: section.id }, 0, "09:30", "10:30", `Room ${ci + 1} ${TAG}`, year.startDate);
    const sessions = await db
      .insert(schema.activitySession)
      .values(sundays.map((date) => ({ sectionId: section.id, date, startTime: "09:30", endTime: "10:30", place: `Room ${ci + 1} ${TAG}`, status: "held" as const })))
      .returning({ id: schema.activitySession.id, date: schema.activitySession.date });

    await chunks(
      sessions.flatMap(({ id: sessionId, date }) =>
        students.map((s) => {
          const r = rnd();
          const status = r < s.shows - 0.06 ? ("present" as const) : r < s.shows ? ("late" as const) : rnd() < 0.3 ? ("excused" as const) : ("absent" as const);
          return { sessionId, sectionId: section.id, studentId: s.id, date, status, recordedBy: section.homeroomTeacherId };
        }),
      ),
      (p) => db.insert(schema.attendance).values(p),
    );

    for (const code of c.subjects) {
      const subjectId = subjects.get(code);
      if (!subjectId) continue;
      const teacherId = teacherIds[youth && code !== "ZEM" ? 0 : (turn++ % 4) + 1];
      const [course] = await db.insert(schema.course).values({ sectionId: section.id, subjectId, teacherId, description: "Sample class with demo data." }).returning();
      // No final exam yet, so this course weighs what it has: together 100.
      await db.insert(schema.courseWeight).values(cats.map((cat, i) => ({ courseId: course.id, categoryId: cat.id, weight: ["30", "20", "50"][i] ?? "0" })));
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
      const { rows, rules } = await computeResults(course.id, term.id, students);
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
    console.log(`  ${level.name} ${c.name}: ${students.length} students, ${c.subjects.length} courses`);
  }
  await addPillars(year, rosters, teacherIds, real.get("student1"), sundays.slice(-6));
  if (process.argv.includes("--logins")) await addLogins(rosters, teacherIds);
  console.log(`Demo data added (${sundays.length} Sundays of attendance). Remove it with: pnpm db:seed:demo --remove`);
}

(process.argv.includes("--remove") ? remove() : add())
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
