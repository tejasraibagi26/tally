/**
 * Finds the user's real, synced paycheque and predicts the next one (the
 * Safe to Spend spec, "Payday from your paycheques"). Pure: callers pass
 * income deposits and "today" (YYYY-MM-DD in the user's zone).
 *
 * Unlike recurringDetection's $1 amount band, a paycheque's amount moves
 * with overtime and tax, so deposits from one payer group within ±15% of
 * their median -- or, when that leaves no steady run (a raise, changing
 * hours), within ±50%, as long as the dates still keep time. Semi-monthly pay (the 15th and the last day) is predicted
 * from its day-of-month anchors with resolvePayDate, not by adding the
 * median gap, which would drift.
 */
import { resolvePayDate, type DayAnchor } from "./incomeScheduleMath";
import { ruleTargetFor } from "./rulesEngine";

export type PaychequeCadence = "weekly" | "biweekly" | "semimonthly" | "monthly";

export interface IncomeDeposit {
  id: string;
  accountId: string;
  merchantName: string | null;
  name: string;
  amount: number; // cents, positive
  date: string; // YYYY-MM-DD: the authorized date when there is one, else posted
}

export interface Paycheque {
  accountId: string;
  /** The payer as the UI names it: the merchant, or the description's kept words. */
  label: string;
  cadence: PaychequeCadence;
  /** Median of the last three deposits that fit. */
  amount: number;
  lastDate: string;
  nextDate: string;
  /** The last three deposits landed within PAYDAY_TOLERANCE_DAYS of where the cadence put them, and the next isn't overdue. */
  confident: boolean;
  depositIds: string[];
  /** The days those landed, oldest first. */
  dates: string[];
}

const AMOUNT_TOLERANCE = 0.15;
const WIDE_AMOUNT_TOLERANCE = 0.5;
const PAYDAY_TOLERANCE_DAYS = 2;
const MIN_DEPOSITS = 3;

const DAY_MS = 86_400_000;
const toDay = (d: string) => Date.parse(`${d}T00:00:00Z`) / DAY_MS;
const fromDay = (n: number) => new Date(n * DAY_MS).toISOString().slice(0, 10);
const gapDays = (a: string, b: string) => toDay(b) - toDay(a);

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}

function dayOfMonth(date: string): number {
  return Number(date.slice(8, 10));
}

/** A day of month as an anchor: 26 or later reads as "the last day" (0), so Feb 28 and Mar 31 agree. */
function anchorOf(date: string): DayAnchor {
  return dayOfMonth(date) >= 26 ? 0 : dayOfMonth(date);
}

/** Every date the anchors resolve to, from the month before `from` through two months after. */
function anchorDates(anchors: DayAnchor[], from: string): string[] {
  const y = Number(from.slice(0, 4));
  const m = Number(from.slice(5, 7)) - 1;
  const dates: string[] = [];
  for (let k = -1; k <= 2; k++) {
    const d = new Date(Date.UTC(y, m + k, 1));
    for (const a of anchors) dates.push(resolvePayDate(d.getUTCFullYear(), d.getUTCMonth(), a));
  }
  return [...new Set(dates)].sort();
}

function nearestAnchorGap(date: string, anchors: DayAnchor[]): number {
  return Math.min(...anchorDates(anchors, date).map((d) => Math.abs(gapDays(d, date))));
}

interface Shape {
  cadence: PaychequeCadence;
  /** Twice-a-month and monthly pay: the days of the month. */
  anchors: DayAnchor[];
  /** Weekly and biweekly pay: a payday (day number) the rest are whole periods from. */
  start: number;
}

/** Days from `date` to the nearest payday `period` days apart from `start`. */
function gridGap(date: string, start: number, period: number): number {
  const m = (((toDay(date) - start) % period) + period) % period;
  return Math.min(m, period - m);
}

/** The payday rhythm that fits best, so one early (holiday) payday doesn't set it. Ties go to the latest date. */
function bestStart(dates: string[], period: number): { start: number; miss: number } {
  let best = { start: 0, miss: Infinity };
  for (const d of dates) {
    const miss = dates.reduce((sum, x) => sum + gridGap(x, toDay(d), period), 0);
    if (miss <= best.miss) best = { start: toDay(d), miss };
  }
  return best;
}

const anchorMiss = (dates: string[], anchors: DayAnchor[]) => dates.reduce((sum, d) => sum + nearestAnchorGap(d, anchors), 0);

/** The day of the month (or two) the deposits fall nearest to; weekend shifts spread them a little. Ties go to the commoner day. */
function bestAnchors(dates: string[], count: 1 | 2): DayAnchor[] {
  const all = dates.map(anchorOf);
  const days = [...new Set(all)].sort((x, y) => all.filter((d) => d === y).length - all.filter((d) => d === x).length || x - y);
  if (days.length <= count) return days;
  const choices = count === 1 ? days.map((d) => [d]) : days.flatMap((d, i) => days.slice(i + 1).map((e) => [d, e]));
  let best = { anchors: choices[0]!, miss: Infinity };
  for (const anchors of choices) {
    const miss = anchorMiss(dates, anchors);
    if (miss < best.miss) best = { anchors, miss };
  }
  return best.anchors;
}

function classify(dates: string[]): Shape | null {
  const g = median(dates.slice(1).map((d, i) => gapDays(dates[i]!, d)));
  if (g >= 6 && g <= 8) return { cadence: "weekly", anchors: [], start: bestStart(dates, 7).start };
  if (g >= 12 && g <= 18) {
    // Every other week or twice a month: whichever puts the paydays nearer
    // to where they fell. Holidays move either by a day or two.
    const { start, miss } = bestStart(dates, 14);
    const anchors = bestAnchors(dates, 2);
    return miss <= anchorMiss(dates, anchors) && g <= 15 ? { cadence: "biweekly", anchors: [], start } : { cadence: "semimonthly", anchors, start: 0 };
  }
  if (g >= 27 && g <= 33) return { cadence: "monthly", anchors: bestAnchors(dates, 1), start: 0 };
  return null;
}

function periodOf(cadence: PaychequeCadence): number | null {
  return cadence === "weekly" ? 7 : cadence === "biweekly" ? 14 : null;
}

/** The first payday after `last` the cadence puts next, clear of last's own (possibly shifted) payday. */
function nextAfter(last: string, { cadence, anchors, start }: Shape): string {
  const period = periodOf(cadence);
  if (period) {
    let next = toDay(last) + 1;
    while (next - toDay(last) <= PAYDAY_TOLERANCE_DAYS || gridGap(fromDay(next), start, period) !== 0) next++;
    return fromDay(next);
  }
  return anchorDates(anchors, last).find((d) => gapDays(last, d) > PAYDAY_TOLERANCE_DAYS)!;
}

/** Did each of the last three deposits land where the cadence put it? */
function onTime(dates: string[], { cadence, anchors, start }: Shape): boolean {
  const period = periodOf(cadence);
  return dates.slice(-MIN_DEPOSITS).every((d) => (period ? gridGap(d, start, period) : nearestAnchorGap(d, anchors)) <= PAYDAY_TOLERANCE_DAYS);
}

/** One payer's deposits as a paycheque, counting those within `tolerance` of the median amount. */
function readRun(label: string, rows: IncomeDeposit[], tolerance: number, today: string): Paycheque | null {
  const mid = median(rows.map((r) => r.amount));
  // Two deposits on one day (a split cheque) count once, as the bigger.
  const byDate = new Map<string, IncomeDeposit>();
  for (const r of rows) {
    if (Math.abs(r.amount - mid) <= mid * tolerance && r.amount > (byDate.get(r.date)?.amount ?? 0)) byDate.set(r.date, r);
  }
  const recent = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(-6);
  if (recent.length < MIN_DEPOSITS) return null;
  const dates = recent.map((r) => r.date);
  const shape = classify(dates);
  if (!shape) return null;

  const nextDate = nextAfter(dates.at(-1)!, shape);
  const overdue = gapDays(nextDate, today) > PAYDAY_TOLERANCE_DAYS;
  return {
    accountId: recent.at(-1)!.accountId,
    label,
    cadence: shape.cadence,
    amount: Math.round(median(recent.slice(-MIN_DEPOSITS).map((r) => r.amount))),
    lastDate: dates.at(-1)!,
    nextDate,
    confident: onTime(dates, shape) && !overdue,
    depositIds: recent.map((r) => r.id),
    dates,
  };
}

/** The strict reading, unless only the wider amounts make a steady run. */
function readPayer(label: string, rows: IncomeDeposit[], today: string): Paycheque | null {
  const strict = readRun(label, rows, AMOUNT_TOLERANCE, today);
  if (strict?.confident) return strict;
  const wide = readRun(label, rows, WIDE_AMOUNT_TOLERANCE, today);
  return wide?.confident ? wide : (strict ?? wide);
}

/** Every payer with a steady cadence, most money a month first. */
export function detectPaycheques(deposits: IncomeDeposit[], today: string): Paycheque[] {
  const payers = new Map<string, { label: string; accounts: Map<string, IncomeDeposit[]> }>();
  for (const d of deposits) {
    if (d.amount <= 0 || d.date > today) continue;
    const label = ruleTargetFor(d)?.label ?? d.name;
    const payer = payers.get(label.toLowerCase()) ?? { label, accounts: new Map<string, IncomeDeposit[]>() };
    payer.accounts.set(d.accountId, [...(payer.accounts.get(d.accountId) ?? []), d]);
    payers.set(label.toLowerCase(), payer);
  }

  const found: Paycheque[] = [];
  for (const { label, accounts } of payers.values()) {
    const each = [...accounts.values()].map((rows) => readPayer(label, rows, today)).filter((p) => p != null);
    // Pay that moved to another account (or a reconnected bank) is only steady across both.
    const across = accounts.size > 1 && !each.some((p) => p.confident) ? readPayer(label, [...accounts.values()].flat(), today) : null;
    found.push(...(across?.confident ? [across] : each));
  }

  const perMonth = (p: Paycheque) => p.amount * (p.cadence === "weekly" ? 52 / 12 : p.cadence === "biweekly" ? 26 / 12 : p.cadence === "semimonthly" ? 2 : 1);
  return found.sort((a, b) => perMonth(b) - perMonth(a));
}

/** The paycheque that sets payday: the biggest confident one. */
export function primaryPaycheque(found: Paycheque[]): Paycheque | null {
  return found.find((p) => p.confident) ?? null;
}

export const CADENCE_LABEL: Record<PaychequeCadence, string> = {
  weekly: "every week",
  biweekly: "every other week",
  semimonthly: "twice a month",
  monthly: "every month",
};
