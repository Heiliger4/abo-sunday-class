import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function Forbidden() {
  return (
    <div className="grid min-h-[60vh] place-items-center p-6 text-center">
      <div>
        <ShieldAlert className="mx-auto size-12 text-gold" />
        <h1 className="mt-4 font-heading text-3xl font-semibold">403</h1>
        <p className="mt-2 text-muted-foreground">You do not have permission to view this page. · ይህን ገጽ ለማየት ፈቃድ የለዎትም።</p>
        <Link href="/portal" className="mt-6 inline-flex rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">
          Portal
        </Link>
      </div>
    </div>
  );
}
