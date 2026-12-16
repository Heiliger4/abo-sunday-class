/**
 * Seeds the minimum needed to start: an administrator account, grading defaults,
 * a current academic year with terms, grades 1 to 12, subjects, hymn groups, Abinet
 * levels and departments (suggested names), landing-page programs,
 * a welcome announcement and a sample online course.
 *
 *   pnpm db:seed                         # creates admin with a random password (printed once)
 *   ADMIN_PASSWORD=... pnpm db:seed      # or choose it
 *
 * Safe to run again, also on a database with data: it only adds what is missing.
 */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import { count, eq } from "drizzle-orm";
import { auth } from "../src/lib/auth";
import { db, schema } from "../src/db";
import { ABINET_LEVELS, DEPARTMENTS, HYMN_GROUPS } from "./sample-content";

async function main() {
  // ── Administrator ──
  const [existingAdmin] = await db.select().from(schema.user).where(eq(schema.user.role, "admin")).limit(1);
  if (!existingAdmin) {
    const username = process.env.ADMIN_USERNAME ?? "admin";
    const password = process.env.ADMIN_PASSWORD ?? randomBytes(9).toString("base64url");
    await auth.api.createUser({
      body: {
        email: `${username}@users.local`,
        password,
        name: "Administrator",
        role: "admin",
        data: { username, displayUsername: username },
      },
    });
    console.log("\n  Administrator account created");
    console.log(`    username: ${username}`);
    console.log(`    password: ${password}`);
    console.log("  (You will be asked to change it after signing in.)\n");
  } else {
    console.log(`Admin already exists (${existingAdmin.username}), skipping.`);
  }

  // ── Grading defaults ──
  const [{ n: catCount }] = await db.select({ n: count() }).from(schema.assessmentCategory);
  if (catCount === 0) {
    await db.insert(schema.assessmentCategory).values([
      { name: "Assignments", nameAm: "የቤት ሥራዎች", weight: "20", expectedCount: 3, defaultMaxMarks: "10", sortOrder: 1 },
      { name: "Quizzes", nameAm: "አጫጭር ፈተናዎች", weight: "10", expectedCount: 2, defaultMaxMarks: "10", sortOrder: 2 },
      { name: "Mid-term exam", nameAm: "የወሰን አጋማሽ ፈተና", weight: "30", expectedCount: 1, defaultMaxMarks: "30", sortOrder: 3 },
      { name: "Final exam", nameAm: "የመጨረሻ ፈተና", weight: "40", expectedCount: 1, defaultMaxMarks: "40", sortOrder: 4 },
    ]);
    const [scale] = await db
      .insert(schema.gradingScale)
      .values({ name: "Standard", passingPercent: "50", isDefault: true })
      .returning();
    await db.insert(schema.gradeBand).values([
      { scaleId: scale.id, label: "A", minPercent: "90", remark: "Excellent" },
      { scaleId: scale.id, label: "B", minPercent: "80", remark: "Very good" },
      { scaleId: scale.id, label: "C", minPercent: "65", remark: "Good" },
      { scaleId: scale.id, label: "D", minPercent: "50", remark: "Satisfactory" },
      { scaleId: scale.id, label: "F", minPercent: "0", remark: "Needs improvement" },
    ]);
    console.log("Grading categories and scale created.");
  }

  // ── Academic structure ──
  const [{ n: yearCount }] = await db.select({ n: count() }).from(schema.academicYear);
  if (yearCount === 0) {
    const [year] = await db
      .insert(schema.academicYear)
      .values({ name: "2026/27", startDate: "2026-09-11", endDate: "2027-07-07", isCurrent: true })
      .returning();
    await db.insert(schema.term).values([
      { academicYearId: year.id, name: "Term 1", startDate: "2026-09-11", endDate: "2027-01-31", sortOrder: 1 },
      { academicYearId: year.id, name: "Term 2", startDate: "2027-02-01", endDate: "2027-07-07", sortOrder: 2 },
    ]);
    await db.insert(schema.subject).values([
      { code: "SCR", name: "Holy Scripture", nameAm: "መጽሐፍ ቅዱስ" },
      { code: "DOC", name: "Doctrine of Faith", nameAm: "ትምህርተ ሃይማኖት" },
      { code: "HIS", name: "Church History", nameAm: "የቤተ ክርስቲያን ታሪክ" },
      { code: "GEZ", name: "Ge'ez Language", nameAm: "ልሳነ ግእዝ" },
      { code: "ZEM", name: "Hymns & Zema", nameAm: "መዝሙርና ዜማ" },
      { code: "SAI", name: "Lives of the Saints", nameAm: "ገድላትና ድርሳናት" },
    ]);
    console.log("Academic year, terms and subjects created.");
  }

  // ── Grades 1 to 12 (adds only the missing ones; older levels are left alone) ──
  const grades = await db
    .insert(schema.level)
    .values(Array.from({ length: 12 }, (_, i) => ({ name: `Grade ${i + 1}`, nameAm: `${i + 1}ኛ ክፍል`, gradeNumber: i + 1, sortOrder: i + 11 })))
    .onConflictDoNothing()
    .returning({ id: schema.level.id });
  if (grades.length) console.log(`${grades.length} grades created.`);

  // ── The other pillars. Suggested names, to be changed to the church's own in the portal. ──
  const [{ n: hymnCount }] = await db.select({ n: count() }).from(schema.hymnGroup);
  if (hymnCount === 0) {
    await db.insert(schema.hymnGroup).values([
      { name: "Children's hymn group", nameAm: "የሕፃናት መዝሙር", category: "children", sortOrder: 1, description: HYMN_GROUPS.children[0], descriptionAm: HYMN_GROUPS.children[1] },
      { name: "Central hymn group", nameAm: "የማዕከላውያን መዝሙር", category: "central", sortOrder: 2, description: HYMN_GROUPS.central[0], descriptionAm: HYMN_GROUPS.central[1] },
      { name: "Youth hymn group", nameAm: "የወጣቶች መዝሙር", category: "youth", sortOrder: 3, description: HYMN_GROUPS.youth[0], descriptionAm: HYMN_GROUPS.youth[1] },
    ]);
  }
  const [{ n: abinetCount }] = await db.select({ n: count() }).from(schema.abinetLevel);
  if (abinetCount === 0) {
    await db.insert(schema.abinetLevel).values(ABINET_LEVELS.map(([name, nameAm, en, am], i) => ({ name, nameAm, description: en, descriptionAm: am, sortOrder: i + 1 })));
  }
  const [{ n: depCount }] = await db.select({ n: count() }).from(schema.serviceDepartment);
  if (depCount === 0) {
    await db.insert(schema.serviceDepartment).values(DEPARTMENTS.map(([name, nameAm, en, am], i) => ({ name, nameAm, description: en, descriptionAm: am, sortOrder: i + 1 })));
  }
  if (!hymnCount || !abinetCount || !depCount) console.log("Hymn groups, Abinet levels and service departments created with suggested names. Change them in the portal to your own.");

  // ── Landing page content ──
  const [{ n: progCount }] = await db.select({ n: count() }).from(schema.program);
  if (progCount === 0) {
    await db.insert(schema.program).values([
      {
        icon: "baby",
        sortOrder: 1,
        titleEn: "Children's Sunday School",
        titleAm: "የሕፃናት ሰንበት ትምህርት",
        descriptionEn: "Bible stories, prayers, songs and the basics of the faith for our youngest members.",
        descriptionAm: "ለታናናሾቻችን የመጽሐፍ ቅዱስ ታሪኮች፣ ጸሎት፣ መዝሙርና የሃይማኖት መሠረቶች።",
      },
      {
        icon: "book",
        sortOrder: 2,
        titleEn: "Scripture & Doctrine",
        titleAm: "መጽሐፍ ቅዱስና ትምህርተ ሃይማኖት",
        descriptionEn: "A structured study of the Holy Scriptures and the teachings of the Tewahedo faith.",
        descriptionAm: "የቅዱሳት መጻሕፍትና የተዋሕዶ ሃይማኖት ትምህርት በሥርዓት የሚጠናበት።",
      },
      {
        icon: "music",
        sortOrder: 3,
        titleEn: "Mezmur & Zema",
        titleAm: "መዝሙርና ዜማ",
        descriptionEn: "Learning the sacred hymns and chants of St. Yared and serving in the choir.",
        descriptionAm: "የቅዱስ ያሬድን ዜማና መዝሙራት መማርና በመዘምራን አገልግሎት መሳተፍ።",
      },
      {
        icon: "languages",
        sortOrder: 4,
        titleEn: "Ge'ez Language",
        titleAm: "ልሳነ ግእዝ",
        descriptionEn: "Reading and understanding Ge'ez, the liturgical language of our Church.",
        descriptionAm: "የቤተ ክርስቲያናችንን የአምልኮ ቋንቋ ግእዝን ማንበብና መረዳት።",
      },
      {
        icon: "users",
        sortOrder: 5,
        titleEn: "Youth Fellowship",
        titleAm: "የወጣቶች ኅብረት",
        descriptionEn: "Discussion, mentorship and service that help young people live their faith today.",
        descriptionAm: "ወጣቶች ሃይማኖታቸውን በዛሬው ሕይወት እንዲኖሩ የሚያግዝ ውይይት፣ ምክርና አገልግሎት።",
      },
      {
        icon: "service",
        sortOrder: 6,
        titleEn: "Service & Charity",
        titleAm: "አገልግሎትና በጎ አድራጎት",
        descriptionEn: "Serving the parish and the needy: faith made visible through love.",
        descriptionAm: "ደብሩንና ችግረኞችን ማገልገል፤ በፍቅር የሚገለጥ ሃይማኖት።",
      },
    ]);
    await db.insert(schema.announcement).values({
      titleEn: "Welcome to our new learning portal",
      titleAm: "ወደ አዲሱ የትምህርት መግቢያችን እንኳን ደህና መጡ",
      bodyEn: "Students and teachers can now access classes, materials, assignments and grades online.",
      bodyAm: "ተማሪዎችና መምህራን ክፍሎችን፣ መርጃዎችን፣ የቤት ሥራዎችንና ውጤቶችን በመስመር ላይ ማግኘት ይችላሉ።",
      audience: "public",
      pinned: true,
    });
    console.log("Programs and announcement created.");
  }

  const [{ n: ocCount }] = await db.select({ n: count() }).from(schema.onlineCourse);
  if (ocCount === 0) {
    const [oc] = await db
      .insert(schema.onlineCourse)
      .values({
        slug: "introduction-to-our-faith",
        titleEn: "Introduction to Our Faith",
        titleAm: "የሃይማኖታችን መግቢያ",
        descriptionEn: "A first look at the life, worship and teaching of the Ethiopian Orthodox Tewahedo Church.",
        descriptionAm: "የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተ ክርስቲያን ሕይወት፣ አምልኮና ትምህርት የመጀመሪያ እይታ።",
        visibility: "public",
        published: true,
        sortOrder: 1,
      })
      .returning();
    await db.insert(schema.onlineLesson).values({
      courseId: oc.id,
      titleEn: "Welcome",
      titleAm: "እንኳን ደህና መጡ",
      videoUrl: "https://www.youtube.com/watch?v=VRoPpDB9JQg",
      sortOrder: 1,
    });
    console.log("Sample online course created.");
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
