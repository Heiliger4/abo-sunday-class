import Image from "next/image";
import { pick, type Locale } from "@/i18n";
import { cn } from "@/lib/utils";

/**
 * Historic Ethiopian processional crosses, cut out of museum photographs.
 * Walters Art Museum, Baltimore; the photographs are in the public domain.
 * They always stand still.
 */
export const CROSSES = {
  lalibela: { w: 485, h: 1100, no: "542889", en: "Pear-shaped cross", am: "ባለ ዕንባ ቅርጽ መስቀል", ageEn: "12th century", ageAm: "፲፪ኛው መቶ ክፍለ ዘመን", noteEn: "Two crosses inside one frame, from the age of Lalibela.", noteAm: "በአንድ ክፈፍ ውስጥ ሁለት መስቀል፣ ከላሊበላ ዘመን።" },
  crescents: { w: 687, h: 1100, no: "542891", en: "Cross of crescents", am: "ባለ ጨረቃ ቅርጽ መስቀል", ageEn: "12th century", ageAm: "፲፪ኛው መቶ ክፍለ ዘመን", noteEn: "The whole body was cast in a single piece.", noteAm: "መላ አካሉ በአንድ ጊዜ የተቀረጸ።" },
  wheel: { w: 849, h: 1100, no: "542890", en: "Wheel of crosses", am: "የመስቀሎች ዑደት", ageEn: "14th century", ageAm: "፲፬ኛው መቶ ክፍለ ዘመን", noteEn: "Small crosses shine out from the centre like rays.", noteAm: "ትናንሽ መስቀሎች እንደ ጨረር ከመካከሉ ይወጣሉ።" },
  mary: { w: 651, h: 1100, no: "542892", en: "Cross of St. Mary", am: "የእመቤታችን መስቀል", ageEn: "15th century", ageAm: "፲፭ኛው መቶ ክፍለ ዘመን", noteEn: "A holy figure is engraved on the panel in the middle.", noteAm: "በመካከሉ ባለው ገጽ ላይ ቅዱስ ሥዕል ተቀርጾበታል።" },
  lattice: { w: 664, h: 1100, no: "542894", en: "Cross of nine circles", am: "ባለ ዘጠኝ ክበብ መስቀል", ageEn: "15th century", ageAm: "፲፭ኛው መቶ ክፍለ ዘመን", noteEn: "Nine interlocking circles, made by the monks' own hands.", noteAm: "እርስ በርስ የተያያዙ ዘጠኝ ክበቦች፣ በመነኮሳት እጅ የተሠራ።" },
  circles: { w: 761, h: 1100, no: "542942", en: "Woven cross", am: "የተጠላለፈ መስቀል", ageEn: "15th century", ageAm: "፲፭ኛው መቶ ክፍለ ዘመን", noteEn: "Thirteen little crosses are hidden in the weave.", noteAm: "በጥልፉ ውስጥ ዐሥራ ሦስት ትናንሽ መስቀሎች ተሰውረዋል።" },
  gondar: { w: 714, h: 1100, no: "542893", en: "Cross of Gondar", am: "የጎንደር መስቀል", ageEn: "18th century", ageAm: "፲፰ኛው መቶ ክፍለ ዘመን", noteEn: "Saints are engraved on every arm, in the style of Gondar.", noteAm: "በጎንደር ዘመን ይትበሃል በየክንዱ ቅዱሳን ተሥለውበታል።" },
} as const;
export type CrossName = keyof typeof CROSSES;

/** Set the height with a class (h-40, for example); the width follows. Decorative unless a title is given. */
export function SacredCross({ name, className, sizes = "240px", priority, locale, described = false }: { name: CrossName; className?: string; sizes?: string; priority?: boolean; locale?: Locale; described?: boolean }) {
  const c = CROSSES[name];
  return (
    <Image
      src={`/images/holy-crosses/${name}.webp`}
      alt={described && locale ? `${pick(locale, c.en, c.am)}, ${pick(locale, c.ageEn, c.ageAm)}` : ""}
      width={c.w}
      height={c.h}
      sizes={sizes}
      priority={priority}
      className={cn("w-auto max-w-none select-none", className)}
    />
  );
}
