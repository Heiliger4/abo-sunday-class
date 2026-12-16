const ONES = ["", "፩", "፪", "፫", "፬", "፭", "፮", "፯", "፰", "፱"];
const TENS = ["", "፲", "፳", "፴", "፵", "፶", "፷", "፸", "፹", "፺"];

/** Ethiopic (Ge'ez) numerals for 1–9999, e.g. 27 → ፳፯, 119 → ፻፲፱. */
export function toGeez(n: number): string {
  if (!Number.isInteger(n) || n <= 0 || n > 9999) return String(n);
  const pair = (v: number) => TENS[Math.floor(v / 10)] + ONES[v % 10];
  const hi = Math.floor(n / 100);
  const lo = n % 100;
  if (hi === 0) return pair(lo);
  return (hi === 1 ? "" : pair(hi)) + "፻" + pair(lo);
}

/** Ge'ez numerals on Amharic pages, ordinary ones on English pages. */
export const numeral = (locale: "en" | "am", n: number) => (locale === "am" ? toGeez(n) : String(n));
