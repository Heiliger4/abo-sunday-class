import Image from "next/image";
import Link from "next/link";
import { Clock } from "lucide-react";
import { EthiopianCross } from "@/components/brand/ethiopian-cross";
import { formatDate, lp, pick, type Dictionary, type Locale } from "@/i18n";
import type { PostCard as Post } from "@/lib/blog";
import { cn } from "@/lib/utils";

export function PostCard({ post, t, locale, big = false, index = 0 }: { post: Post; t: Dictionary; locale: Locale; big?: boolean; index?: number }) {
  const href = lp(locale, `/blog/${post.slug}`);
  const title = pick(locale, post.titleEn, post.titleAm);
  const author = locale === "am" && post.authorNameAm ? post.authorNameAm : post.authorName;
  return (
    <article
      data-reveal
      style={{ "--d": (index % 3) * 80 } as React.CSSProperties}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition duration-500 hover:-translate-y-1 hover:shadow-xl",
        big && "lg:flex-row",
      )}
    >
      <div className={cn("relative aspect-[16/10] overflow-hidden bg-night", big && "lg:aspect-auto lg:w-[56%]")}>
        {post.coverUrl ? (
          <Image
            src={post.coverUrl}
            alt=""
            fill
            sizes={big ? "(min-width: 1024px) 640px, 100vw" : "(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"}
            className="object-cover transition duration-700 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(ellipse_at_center,color-mix(in_oklch,var(--gold)_22%,transparent),transparent_70%)]">
            <EthiopianCross className="size-20 text-gold/60" strokeWidth={1.4} />
          </div>
        )}
        {post.categoryEn ? (
          <span className="absolute top-3 left-3 rounded-md bg-night/80 px-2.5 py-1 text-[11px] font-semibold tracking-[0.15em] text-gold uppercase backdrop-blur">
            {pick(locale, post.categoryEn, post.categoryAm)}
          </span>
        ) : null}
        {post.featured ? (
          <span className="absolute top-3 right-3 rounded-md bg-gold px-2 py-1 text-[11px] font-semibold text-night">★ {t.blog.featured}</span>
        ) : null}
      </div>
      <div className={cn("flex flex-1 flex-col p-6", big && "lg:justify-center lg:p-10")}>
        <h3 className={cn("font-heading font-semibold text-balance", big ? "text-3xl lg:text-4xl" : "text-2xl")}>
          <Link href={href} className="after:absolute after:inset-0 hover:text-primary dark:hover:text-gold">
            {title}
          </Link>
        </h3>
        <p className={cn("mt-3 text-muted-foreground", big ? "line-clamp-4 text-lg" : "line-clamp-3")}>{pick(locale, post.excerptEn, post.excerptAm)}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-5 text-xs text-muted-foreground">
          {author ? <span className="font-medium text-foreground">{author}</span> : null}
          {post.publishedAt ? <time dateTime={post.publishedAt.toISOString()}>{formatDate(locale, post.publishedAt)}</time> : null}
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3" /> {t.blog.minRead.replace("{n}", String(post.readingMinutes))}
          </span>
        </div>
      </div>
    </article>
  );
}
