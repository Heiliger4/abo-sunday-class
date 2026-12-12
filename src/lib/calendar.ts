/**
 * Church-calendar helpers. Dates are computed in Addis Ababa local time (UTC+3,
 * no DST). Fixed feasts follow the usual Gregorian equivalents, including the
 * one-day shifts around Ethiopian leap years; Fasika uses the Orthodox computus.
 */
const ADDIS_OFFSET_MS = 3 * 3600_000;
const DAY = 86_400_000;

const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const utc = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d);

/** Orthodox Easter (Julian computus) as a Gregorian date, valid 1900–2099. */
export function orthodoxEaster(y: number) {
  const a = y % 4, b = y % 7, c = y % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31);
  const day = ((d + e + 114) % 31) + 1;
  return utc(y, month, day) + 13 * DAY;
}

const FEAST_DATE: Record<string, (y: number) => number> = {
  enkutatash: (y) => utc(y, 9, isLeap(y + 1) ? 12 : 11),
  meskel: (y) => utc(y, 9, isLeap(y + 1) ? 28 : 27),
  genna: (y) => utc(y, 1, 7),
  timkat: (y) => utc(y, 1, isLeap(y) ? 20 : 19),
  fasika: orthodoxEaster,
  filseta: (y) => utc(y, 8, 22),
};

/** Today's date in Addis as a UTC-midnight timestamp. */
function addisToday(now: number) {
  const d = new Date(now + ADDIS_OFFSET_MS);
  return utc(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

export type FeastOccurrence = { key: string; date: string; days: number };

/** The next occurrence of each feast, soonest first. */
export function upcomingFeasts(keys: string[], now: number): FeastOccurrence[] {
  const today = addisToday(now);
  const year = new Date(today).getUTCFullYear();
  return keys
    .filter((k) => k in FEAST_DATE)
    .map((key) => {
      let t = FEAST_DATE[key](year);
      if (t < today) t = FEAST_DATE[key](year + 1);
      return { key, date: new Date(t).toISOString().slice(0, 10), days: Math.round((t - today) / DAY) };
    })
    .sort((a, b) => a.days - b.days);
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Minutes after midnight from "6:00 AM", "18:30", "5 PM". */
function parseTime(s: string): number {
  const m = s.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);
  if (!m) return 0;
  let h = Number(m[1]) % 24;
  const min = Number(m[2] ?? 0);
  const ap = m[3]?.toLowerCase();
  if (ap === "pm" && h < 12) h += 12;
  if (ap === "am" && h === 12) h = 0;
  return h * 60 + min;
}

/** Index of the next scheduled item (by weekday + time) from now in Addis. */
export function nextScheduleIndex(items: { day: string; time: string }[], now: number): number {
  if (!items.length) return -1;
  const d = new Date(now + ADDIS_OFFSET_MS);
  const nowMin = d.getUTCDay() * 1440 + d.getUTCHours() * 60 + d.getUTCMinutes();
  let best = -1;
  let bestDelta = Infinity;
  items.forEach((it, i) => {
    const wd = WEEKDAYS.findIndex((w) => w.toLowerCase() === it.day.trim().toLowerCase());
    if (wd < 0) return;
    let delta = wd * 1440 + parseTime(it.time) - nowMin;
    if (delta < 0) delta += 7 * 1440;
    if (delta < bestDelta) {
      bestDelta = delta;
      best = i;
    }
  });
  return best;
}
