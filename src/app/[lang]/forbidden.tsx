import Link from "next/link";
import { lp } from "@/i18n";
import { getDict } from "@/lib/i18n-server";
import { ShieldAlert } from "lucide-react";

export default async function Forbidden() {
  const { locale, t } = await getDict();
  return (
    <div className="grid min-h-[60vh] place-items-center p-6 text-center">
      <div>
        <ShieldAlert className="mx-auto size-12 text-gold" />
        <h1 className="mt-4 font-heading text-3xl font-semibold">403</h1>
        <p className="mt-2 text-muted-foreground">{t.common.forbidden}</p>
        <Link href={lp(locale, "/portal")} className="mt-6 inline-flex rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">
          {t.nav.portal}
        </Link>
      </div>
    </div>
  );
}
