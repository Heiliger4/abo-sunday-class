# Assumptions

Decisions taken where the Sunday School specification was silent, or where it met something that already existed. Each can be changed later. All dated 2026-12-16.

## Defaults from section 14

| # | Decision | Reason |
| --- | --- | --- |
| Q1 | Kept the existing stack: one Next.js app with PostgreSQL | It works, and the spec says not to rewrite it |
| Q2 | Students sign in with their student code (ABO-00001) and a password from an admin, shown once | Children may have no email |
| Q3 | Guardian name, relation and phone are stored; only the student's admins and teachers see them | Default |
| Q4 | **Differs from the default:** English stays at `/` and Amharic at `/am` | Chosen earlier by the owner. Every new text exists in both languages |
| Q5 | Dates are stored as Gregorian and shown through one function (`formatDate`) | Ethiopian dates can be added there as a setting |
| Q6, Q7 | 11 departments and 6 Abinet levels are seeded with suggested names and descriptions. They are suggestions, not facts about this church; the main admin changes them | The owner asked for a detailed seed |
| Q8 | Hymn category is a label; placement is by hand | Default |
| Q9 | Category weights are set for the school and can differ per course | The existing gradebook already worked by category |
| Q10 | Promotion is suggested from 50 / 100 and 70% attendance; editable under Grading Settings | Default |
| Q11 | Attendance is taken in all four pillars; only course attendance counts for promotion | Default |
| Q12, Q13 | Roles are assignments on one account; a student can get a teacher profile | Default |
| Q14 | CSV or pasted Excel cells, at most 200 students at a time, with a check first | Reads Excel data without another library |
| Q15 | No SMS or Telegram | Default |
| Q16 | Servants, history and gallery are public; one switch makes them members-only | Default |
| Q17, Q18 | **Confirmed by the owner:** the main admin enters and changes the servants' stories, the church history and the photos in the portal. Nobody is added automatically, and the detailed example people, dates and events are invented; they are marked "Sample" in the admin desk only, history is seeded only locally; nine example servants are also on the live site at the owner's request, until they are edited | Owner's decision, 2026-12-16 |
| Q19 | **Confirmed by the owner:** the main admin records and changes the consent of each servant and photo. Without consent the database itself refuses to publish | Owner's decision, 2026-12-16; BR28 |

## Other decisions

- **Student identity.** `student_profile` is keyed by the user account, so two profiles for one account are impossible.
- **Old levels** (Children, Middle, Youth, Adults) keep their history but take no new classes. New classes need a grade from 1 to 12.
- **Existing duplicate enrollments** in one year: the migration keeps the newest active and closes the others as transferred.
- **Start dates of old enrollments** were unknown, so they count from the first day of their academic year.
- **Who registers students:** the main admin and course admins. The matrix gives hymn and Abinet admins "student accounts only" but profiles read-only; they can give a student a new password, not create one.
- **Publishing results:** course admins only (the matrix). The old setting that let teachers publish is gone. Results already published stay as they are.
- **Missing marks** stay empty and are counted separately. In the total they count as 0, and the publisher is told how many there are.
- **Final result of the year** = mean of the subjects, each the mean of its published terms.
- **Attendance rate** = (present + late) / all recorded sessions, excused ones included, as the existing charts already did. Shown next to every rate.
- **Attendance on the day of a move** belongs to the new group.
- **Department leaders** are a title only. A leader who should take attendance needs a department admin role.
- **Archiving a student** (inactive, moved away) closes the login and ends all open placements.
- **Graduates** keep their login and their other memberships; the other pillars decide about those.
- **Section capacity** blocks further enrollment when it is set. Timetable clashes only warn, unless blocking is switched on.
- **Closing a year** requires an outcome for every student first. Afterwards only the main admin can correct it, with a reason.
- **Media managers** may also prepare servants, history and gallery drafts. Only the main admin publishes.
- **The existing photo board** on the home page stays; the new albums are separate.
- **Records with history** (classes with students, courses with marks, gradebook columns with marks) can no longer be deleted.
- **One language per page** (owner's decision, replaces rule N8): English pages are English only and Amharic pages Amharic only. Names such as Abinet are written in Latin letters on English pages.
- **Name of the site:** Saris Abo Orthodox Tewahedo Church (owner's decision). The live site keeps a name saved under Website Content until it is changed there.
- **Crosses** stand still and are photographs of historic crosses (Walters Art Museum, public domain).
