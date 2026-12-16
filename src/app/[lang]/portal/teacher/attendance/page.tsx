import { redirect } from "next/navigation";
import { lp } from "@/i18n";
import { getLocale } from "@/lib/i18n-server";

/** Attendance now covers all four pillars on one page. */
export default async function OldAttendancePage() {
  redirect(lp(await getLocale(), "/portal/attendance"));
}
