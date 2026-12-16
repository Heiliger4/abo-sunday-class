/**
 * Publishes the gallery albums made from the site's own, openly licensed photos.
 * These are real photos with true captions, so they may go on the live site.
 *
 *   pnpm db:seed:gallery     # does nothing if there are albums already
 */
import "dotenv/config";
import { count, eq } from "drizzle-orm";
import { db, schema } from "../src/db";
import { GALLERY } from "../src/lib/gallery";
import { ALBUMS } from "./sample-content";

async function main() {
  const [{ n }] = await db.select({ n: count() }).from(schema.galleryAlbum);
  if (n) return console.log(`There are ${n} albums already, nothing added.`);
  const [admin] = await db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.role, "admin")).limit(1);
  const pictures = new Map(GALLERY.map((g) => [g.id, g]));
  await db.transaction(async (tx) => {
    for (const [k, { ids, en, am, ...v }] of ALBUMS.entries()) {
      const shared = { status: "published" as const, createdBy: admin?.id };
      const [album] = await tx.insert(schema.galleryAlbum).values({ ...shared, ...v, descriptionEn: en, descriptionAm: am, featured: k < 3, sortOrder: k }).returning();
      const photos = ids.flatMap((id, i) => {
        const g = pictures.get(id);
        if (!g) return [];
        const credit = (word: string) => (g.credit ? `. ${word}: ${g.credit.author}, ${g.credit.license}` : "");
        return [{ ...shared, featured: i === 0, albumId: album.id, image: g.src, width: g.w, height: g.h, sortOrder: i, consent: true, captionEn: g.en + credit("Photo"), captionAm: g.am + credit("ፎቶ"), altEn: g.en, altAm: g.am }];
      });
      await tx.insert(schema.galleryPhoto).values(photos);
      console.log(`  ${v.titleEn}: ${photos.length} photos`);
    }
    await tx.insert(schema.auditLog).values({ actorId: null, action: "gallery.seed", entity: "showcase_album", after: { albums: ALBUMS.length } });
  });
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
