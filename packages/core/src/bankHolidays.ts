/**
 * Canada's bank holidays (the days Payments Canada doesn't settle), so a
 * payday on one is moved to the business day before. Worked out, not listed,
 * so there's no table to extend each year. Provincial days aren't included.
 */

const iso = (d: Date) => d.toISOString().slice(0, 10);
const utc = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d));

/** The nth given weekday of a month (0 = Sunday). */
function nthWeekday(year: number, month: number, weekday: number, n: number): string {
  const first = utc(year, month, 1).getUTCDay();
  return iso(utc(year, month, 1 + ((weekday - first + 7) % 7) + (n - 1) * 7));
}

/** Easter Sunday (the Gregorian computus). */
function easter(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return utc(year, Math.floor(n / 31), (n % 31) + 1);
}

function holidaysOf(year: number): Set<string> {
  const goodFriday = easter(year);
  goodFriday.setUTCDate(goodFriday.getUTCDate() - 2);
  const victoria = utc(year, 5, 24); // the Monday before May 25
  victoria.setUTCDate(24 - ((victoria.getUTCDay() + 6) % 7));
  const days = new Set([iso(goodFriday), iso(victoria), nthWeekday(year, 9, 1, 1), nthWeekday(year, 10, 1, 2)]);
  // Fixed dates; one on a weekend is observed on the next free weekday.
  for (const [m, d] of [[1, 1], [7, 1], [9, 30], [11, 11], [12, 25], [12, 26]] as const) {
    const day = utc(year, m, d);
    while (day.getUTCDay() % 6 === 0 || days.has(iso(day))) day.setUTCDate(day.getUTCDate() + 1);
    days.add(iso(day));
  }
  return days;
}

const cache = new Map<number, Set<string>>();

export function isBankHoliday(date: string): boolean {
  const year = Number(date.slice(0, 4));
  if (!cache.has(year)) cache.set(year, holidaysOf(year));
  return cache.get(year)!.has(date);
}

/** The date itself, or the last business day before it when it's a weekend or bank holiday. Never after. */
export function businessDayOnOrBefore(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  while (d.getUTCDay() % 6 === 0 || isBankHoliday(iso(d))) d.setUTCDate(d.getUTCDate() - 1);
  return iso(d);
}
