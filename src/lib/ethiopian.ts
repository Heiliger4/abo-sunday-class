import { orthodoxEaster } from "@/lib/calendar";

/**
 * The Ethiopian Orthodox Tewahedo calendar: date conversion, feasts, fasts and
 * the monthly commemorations. Pure functions on UTC-midnight timestamps, safe
 * to run on the server and in the browser.
 *
 * Moveable days hang on Fasika (the Orthodox computus, as in Bahire Hasab);
 * fixed days hang on their Ethiopian date. Genna always falls on 7 January,
 * which is Tahsas 29, or Tahsas 28 in the year after a six-day Pagume.
 */
const DAY = 86_400_000;
/** Julian Day Number of the day before Meskerem 1, year 1, and of 1 January 1970. */
const EPOCH_JDN = 1_724_221;
const UNIX_JDN = 2_440_588;

export type EthDate = { y: number; m: number; d: number };
type Text = { en: string; am: string };

export const MONTHS: Text[] = [
  { en: "Meskerem", am: "መስከረም" },
  { en: "Tikimt", am: "ጥቅምት" },
  { en: "Hidar", am: "ኅዳር" },
  { en: "Tahsas", am: "ታኅሣሥ" },
  { en: "Tir", am: "ጥር" },
  { en: "Yekatit", am: "የካቲት" },
  { en: "Megabit", am: "መጋቢት" },
  { en: "Miyazya", am: "ሚያዝያ" },
  { en: "Ginbot", am: "ግንቦት" },
  { en: "Sene", am: "ሰኔ" },
  { en: "Hamle", am: "ሐምሌ" },
  { en: "Nehase", am: "ነሐሴ" },
  { en: "Pagume", am: "ጳጉሜን" },
];

export const WEEKDAYS: (Text & { shortEn: string; shortAm: string })[] = [
  { en: "Sunday", am: "እሑድ", shortEn: "Sun", shortAm: "እሑድ" },
  { en: "Monday", am: "ሰኞ", shortEn: "Mon", shortAm: "ሰኞ" },
  { en: "Tuesday", am: "ማክሰኞ", shortEn: "Tue", shortAm: "ማክሰ" },
  { en: "Wednesday", am: "ረቡዕ", shortEn: "Wed", shortAm: "ረቡዕ" },
  { en: "Thursday", am: "ሐሙስ", shortEn: "Thu", shortAm: "ሐሙስ" },
  { en: "Friday", am: "ዓርብ", shortEn: "Fri", shortAm: "ዓርብ" },
  { en: "Saturday", am: "ቅዳሜ", shortEn: "Sat", shortAm: "ቅዳሜ" },
];

/** Years are named after the evangelists, in turn. */
const EVANGELISTS: Text[] = [
  { en: "John", am: "ዮሐንስ" },
  { en: "Matthew", am: "ማቴዎስ" },
  { en: "Mark", am: "ማርቆስ" },
  { en: "Luke", am: "ሉቃስ" },
];
export const evangelistOf = (y: number) => EVANGELISTS[y % 4];

/** Length of a month: 30 days, and 5 for Pagume (6 every fourth year). */
export const monthLength = (y: number, m: number) => (m < 13 ? 30 : y % 4 === 3 ? 6 : 5);

export function toTime({ y, m, d }: EthDate) {
  const jdn = EPOCH_JDN + 365 * (y - 1) + Math.floor(y / 4) + 30 * (m - 1) + d - 1;
  return (jdn - UNIX_JDN) * DAY;
}

export function fromTime(t: number): EthDate {
  const days = Math.floor(t / DAY) + UNIX_JDN - EPOCH_JDN;
  const cycle = Math.floor(days / 1461);
  const r = days - cycle * 1461;
  // Each four-year cycle runs 365, 365, 366, 365 days.
  const n = r < 365 ? 0 : r < 730 ? 1 : r < 1096 ? 2 : 3;
  const start = [0, 365, 730, 1096][n];
  const doy = r - start;
  return { y: cycle * 4 + n + 1, m: Math.floor(doy / 30) + 1, d: (doy % 30) + 1 };
}

export type DayKind = "feast" | "fast";
export type Feast = { t: number; key: string; major: boolean; name: Text };
export type Fast = { key: string; from: number; to: number; name: Text; note: Text };

/** Fixed feasts by Ethiopian month and day. `major` marks the great feasts. */
const FIXED: [m: number, d: number, major: 0 | 1, en: string, am: string][] = [
  [1, 1, 1, "Enkutatash (New Year), St. John the Baptist", "እንቁጣጣሽ፣ ቅዱስ ዮሐንስ"],
  [1, 16, 0, "Demera, eve of Meskel", "ደመራ"],
  [1, 17, 1, "Meskel, Finding of the True Cross", "መስቀል"],
  [2, 5, 1, "Abune Gebre Menfes Kidus", "አቡነ ገብረ መንፈስ ቅዱስ"],
  [3, 6, 0, "Debre Qusquam", "ደብረ ቍስቋም"],
  [3, 12, 0, "Archangel Michael", "ቅዱስ ሚካኤል"],
  [3, 21, 1, "Hidar Tsion, St. Mary of Zion", "ኅዳር ጽዮን ማርያም"],
  [4, 3, 0, "Presentation of St. Mary in the Temple", "በዓታ ለማርያም"],
  [4, 19, 0, "Archangel Gabriel", "ቅዱስ ገብርኤል"],
  [5, 6, 0, "Circumcision of the Lord", "ግዝረተ ኢየሱስ"],
  [5, 11, 1, "Timkat, Baptism of the Lord", "ጥምቀት"],
  [5, 12, 0, "Cana of Galilee, St. Michael", "ቃና ዘገሊላ፣ ቅዱስ ሚካኤል"],
  [5, 21, 0, "Asterio, Dormition of St. Mary", "አስተርእዮ ማርያም"],
  [6, 8, 0, "Simeon receives the Lord in the Temple", "ልደተ ስምዖን"],
  [6, 16, 0, "Kidane Mihret, Covenant of Mercy", "ኪዳነ ምሕረት"],
  [7, 5, 1, "Abune Gebre Menfes Kidus", "አቡነ ገብረ መንፈስ ቅዱስ"],
  [7, 27, 0, "Medhane Alem", "መድኃኔ ዓለም"],
  [7, 29, 0, "Annunciation", "ትስብእት (በዓለ ብሥራት)"],
  [8, 23, 0, "St. George the Martyr", "ቅዱስ ጊዮርጊስ"],
  [9, 1, 0, "Lideta, Nativity of St. Mary", "ልደታ ለማርያም"],
  [10, 12, 0, "Archangel Michael", "ቅዱስ ሚካኤል"],
  [11, 5, 0, "Saints Peter and Paul", "ቅዱሳን ጴጥሮስ ወጳውሎስ"],
  [11, 7, 0, "Holy Trinity", "ቅድስት ሥላሴ"],
  [11, 19, 0, "Archangel Gabriel, St. Kirkos and St. Iyelouta", "ቅዱስ ገብርኤል፣ ቂርቆስና ኢየሉጣ"],
  [12, 13, 1, "Debre Tabor (Buhe), the Transfiguration", "ደብረ ታቦር (ቡሄ)"],
  [12, 16, 1, "Filseta, Assumption of St. Mary", "ፍልሰታ ለማርያም"],
  [12, 24, 0, "Abune Tekle Haymanot", "አቡነ ተክለ ሃይማኖት"],
  [13, 3, 0, "Archangel Raphael", "ቅዱስ ሩፋኤል"],
];

/** Moveable days, in days from Fasika. */
const MOVEABLE: [offset: number, major: 0 | 1, en: string, am: string][] = [
  [-28, 0, "Debre Zeit, Mount of Olives", "ደብረ ዘይት"],
  [-7, 1, "Hosanna, Palm Sunday", "ሆሳዕና"],
  [-3, 0, "Holy Thursday", "ጸሎተ ሐሙስ"],
  [-2, 1, "Siklet, Good Friday", "ስቅለት"],
  [0, 1, "Fasika, the Resurrection", "ፋሲካ (ትንሣኤ)"],
  [24, 0, "Rikbe Kahnat", "ርክበ ካህናት"],
  [39, 1, "Erget, the Ascension", "ዕርገት"],
  [49, 1, "Peraklitos, Pentecost", "ጰራቅሊጦስ"],
];

/** Saints and feasts remembered on the same day of every month. */
export const MONTHLY: Record<number, Text> = {
  1: { en: "Lideta Mariam", am: "ልደታ ማርያም" },
  3: { en: "Beata Mariam", am: "በዓታ ማርያም" },
  5: { en: "Abune Gebre Menfes Kidus", am: "አቡነ ገብረ መንፈስ ቅዱስ" },
  7: { en: "Holy Trinity", am: "ቅድስት ሥላሴ" },
  12: { en: "Archangel Michael", am: "ቅዱስ ሚካኤል" },
  13: { en: "Egziabher Ab", am: "እግዚአብሔር አብ" },
  16: { en: "Kidane Mihret", am: "ኪዳነ ምሕረት" },
  19: { en: "Archangel Gabriel", am: "ቅዱስ ገብርኤል" },
  21: { en: "St. Mary", am: "እግዝእትነ ማርያም" },
  23: { en: "St. George", am: "ቅዱስ ጊዮርጊስ" },
  24: { en: "Abune Tekle Haymanot", am: "አቡነ ተክለ ሃይማኖት" },
  27: { en: "Medhane Alem", am: "መድኃኔ ዓለም" },
  29: { en: "Be'ale Egziabher", am: "በዓለ እግዚአብሔር" },
};

/** Fasika inside Ethiopian year y (which ends in Gregorian year y + 8). */
export const fasikaOf = (y: number) => orthodoxEaster(y + 8);
export const gennaOf = (y: number) => Date.UTC(y + 8, 0, 7);

export function feastsOfYear(y: number): Feast[] {
  const fasika = fasikaOf(y);
  return [
    ...FIXED.map(([m, d, major, en, am]) => ({ t: toTime({ y, m, d }), key: `${m}-${d}`, major: major === 1, name: { en, am } })),
    { t: gennaOf(y), key: "genna", major: true, name: { en: "Genna, the Nativity of the Lord", am: "ገና (ልደተ እግዚእ)" } },
    ...MOVEABLE.map(([o, major, en, am]) => ({ t: fasika + o * DAY, key: `f${o}`, major: major === 1, name: { en, am } })),
  ].sort((a, b) => a.t - b.t);
}

/** The long fasts of Ethiopian year y, in order. */
export function fastsOfYear(y: number): Fast[] {
  const fasika = fasikaOf(y);
  const genna = gennaOf(y);
  const list: Fast[] = [
    {
      key: "nebiyat",
      from: toTime({ y, m: 3, d: 15 }),
      to: genna - DAY,
      name: { en: "Fast of the Prophets (Advent)", am: "ጾመ ነቢያት" },
      note: { en: "Preparing for Genna, as the prophets waited for the Lord.", am: "ነቢያት የጌታን መምጣት እንደጠበቁ፣ ለልደት በዓል የምንዘጋጅበት ጾም።" },
    },
    {
      key: "gahad",
      from: toTime({ y, m: 5, d: 10 }),
      to: toTime({ y, m: 5, d: 10 }),
      name: { en: "Gahad, eve of Timkat", am: "ጾመ ገሃድ (ከተራ)" },
      note: { en: "A one-day fast on Ketera, the eve of Timkat.", am: "በጥምቀት ዋዜማ፣ በከተራ የሚጾም የአንድ ቀን ጾም።" },
    },
    {
      key: "nenewe",
      from: fasika - 69 * DAY,
      to: fasika - 67 * DAY,
      name: { en: "Fast of Nineveh", am: "ጾመ ነነዌ" },
      note: { en: "Three days, remembering the repentance of Nineveh.", am: "የነነዌ ሰዎችን ንስሐ የምናስብበት የሦስት ቀን ጾም።" },
    },
    {
      key: "abiy",
      from: fasika - 55 * DAY,
      to: fasika - DAY,
      name: { en: "Great Lent (Abiy Tsom)", am: "ዐቢይ ጾም" },
      note: { en: "Fifty-five days, ending with Holy Week and Fasika.", am: "በሰሙነ ሕማማትና በትንሣኤ የሚፈጸም የአምሳ አምስት ቀን ጾም።" },
    },
    {
      key: "hawaryat",
      from: fasika + 50 * DAY,
      to: toTime({ y, m: 11, d: 4 }),
      name: { en: "Fast of the Apostles (Sene Tsom)", am: "ጾመ ሐዋርያት (የሰኔ ጾም)" },
      note: { en: "From the day after Pentecost to the eve of Saints Peter and Paul.", am: "ከጰራቅሊጦስ ማግስት እስከ ጴጥሮስ ወጳውሎስ በዓል ዋዜማ።" },
    },
    {
      key: "filseta",
      from: toTime({ y, m: 12, d: 1 }),
      to: toTime({ y, m: 12, d: 15 }),
      name: { en: "Fast of Filseta", am: "ጾመ ፍልሰታ" },
      note: { en: "Fifteen days in honour of the Assumption of St. Mary.", am: "የእመቤታችንን ፍልሰት በማሰብ የሚጾም የአሥራ አምስት ቀን ጾም።" },
    },
  ];
  return list.sort((a, b) => a.from - b.from);
}

const WEEKLY_FAST: Text = { en: "Wednesday and Friday fast", am: "ጾመ ድኅነት (ረቡዕና ዓርብ)" };

export type DayInfo = {
  t: number;
  eth: EthDate;
  weekday: number;
  feasts: Feast[];
  /** The fast kept that day, if any: a long fast, or the weekly one. */
  fast: { name: Text; weekly: boolean } | null;
  monthly: Text | null;
};

/** Everything about each day of one Ethiopian month. */
export function monthDays(y: number, m: number): DayInfo[] {
  const feasts = feastsOfYear(y);
  const fasts = fastsOfYear(y);
  const fasika = fasikaOf(y);
  const genna = gennaOf(y);
  const timkat = toTime({ y, m: 5, d: 11 });
  return Array.from({ length: monthLength(y, m) }, (_, i) => {
    const eth = { y, m, d: i + 1 };
    const t = toTime(eth);
    const weekday = new Date(t).getUTCDay();
    const long = fasts.find((f) => t >= f.from && t <= f.to);
    // No Wednesday or Friday fast in the fifty days of Easter, nor on Genna and Timkat.
    const free = (t >= fasika && t <= fasika + 49 * DAY) || t === genna || t === timkat;
    const fast = long ? { name: long.name, weekly: false } : (weekday === 3 || weekday === 5) && !free ? { name: WEEKLY_FAST, weekly: true } : null;
    return { t, eth, weekday, feasts: feasts.filter((f) => f.t === t), fast, monthly: m < 13 ? (MONTHLY[eth.d] ?? null) : null };
  });
}
