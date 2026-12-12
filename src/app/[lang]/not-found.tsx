import Link from "next/link";
import { EthiopianCross } from "@/components/brand/ethiopian-cross";

export default function NotFound() {
  return (
    <div className="bg-parchment grid min-h-dvh place-items-center p-6 text-center">
      <div className="stagger">
        <EthiopianCross style={{ "--i": 0 } as React.CSSProperties} animated className="mx-auto size-24 text-gold" strokeWidth={1.8} />
        <h1 style={{ "--i": 1 } as React.CSSProperties} className="mt-6 font-heading text-6xl font-semibold">404</h1>
        <p style={{ "--i": 2 } as React.CSSProperties} className="mt-3 text-muted-foreground">
          Page not found · ገጹ አልተገኘም
        </p>
        <Link
          style={{ "--i": 3 } as React.CSSProperties}
          href="/"
          className="mt-8 inline-flex rounded-md bg-primary px-6 py-3 font-semibold text-primary-foreground"
        >
          Home · መነሻ
        </Link>
      </div>
    </div>
  );
}
