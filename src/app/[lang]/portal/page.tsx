import { redirect } from "next/navigation";
import { lp } from "@/i18n";
import { getLocale } from "@/lib/i18n-server";
import { requireUser } from "@/lib/session";

export default async function PortalIndex() {
  const locale = await getLocale();
  const user = await requireUser(locale);
  redirect(lp(locale, `/portal/${user.role}`));
}
