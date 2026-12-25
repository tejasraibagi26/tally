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
import { businessDayOnOrBefore } from "./bankHolidays";
import { resolvePayDate, type DayAnchor } from "./incomeScheduleMath";
import { normalizeMerchantKey, sameMerchant } from "./recurringDetection";
import { ruleTargetFor } from "./rulesEngine";

export type PaychequeCadence = "weekly" | "biweekly" | "semimonthly" | "monthly";

export interface IncomeDeposit {
  id: string;
  accountId: string;
  merchantName: string | null;
  name: string;
  amount: number; // cents, positive
  date: string; // YYYY-MM-DD: the authorized date when there is one, else posted
  /**
   * Not marked as income ("other"), or marked a transfer. Never a paycheque
   * by itself; it can only fill a gap in one already found (fillGaps).
   */
  evidence?: "other" | "transfer";
  /** The user (or the bank) filed it as a paycheque. When any are, only those are looked at for pay. */
  isPay?: boolean;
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
  /** Nearly every recent deposit landed within PAYDAY_TOLERANCE_DAYS of where the cadence puts it, and the next isn't overdue. */
  confident: boolean;
  depositIds: string[];
  /** The days those landed, oldest first. */
  dates: string[];
  /** Twice-a-month and monthly pay: the days of the month it's due. */
  anchors: DayAnchor[];
  /** Weekly and biweekly pay: the next payday before any move for a holiday, to count on from. */
  countFrom: string | null;
}

const AMOUNT_TOLERANCE = 0.15;
const WIDE_AMOUNT_TOLERANCE = 0.5;
const PAYDAY_TOLERANCE_DAYS = 2;
const MIN_DEPOSITS = 3;
/** Money that isn't pay however regularly it comes. */
const NOT_PAY = /\b(interest|dividends?|cash ?back|refund|rebate)\b/i;
/** A payer this much smaller than the biggest one can't stand in for it when the biggest looks unsteady. */
const SIDE_INCOME_SHARE = 0.25;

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

/** The anchors a date could stand for: its own day, or from the 26th also "the last day" (0), so Feb 28 and Mar 31 agree. */
function anchorsOf(date: string): DayAnchor[] {
  const day = dayOfMonth(date);
  return day >= 26 ? [0, day] : [day];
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
  const after = toDay(date) + (period - m);
  // Paid ahead of a holiday, it's on time for the payday that follows.
  const moved = Math.abs(gapDays(businessDayOnOrBefore(fromDay(after)), date));
  return Math.min(m, period - m, moved);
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

/** The day of the month (or two) the deposits fall nearest to; weekend shifts spread them a little. Ties go to the last day, then the commoner one. */
function bestAnchors(dates: string[], count: 1 | 2): DayAnchor[] {
  const all = dates.flatMap(anchorsOf);
  const times = (d: DayAnchor) => all.filter((x) => x === d).length;
  const days = [...new Set(all)].sort((x, y) => Number(y === 0) - Number(x === 0) || times(y) - times(x) || x - y);
  const singles = days.map((d) => [d]);
  const choices = count === 1 ? singles : [...days.flatMap((d, i) => days.slice(i + 1).map((e) => [d, e])), ...singles];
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

/** The first payday after `last` the cadence puts next, clear of last's own (possibly moved) payday. A weekend or holiday moves it earlier, never later. */
function nextAfter(last: string, { cadence, anchors, start }: Shape): { date: string; countFrom: string | null } {
  const period = periodOf(cadence);
  const clear = (d: string) => gapDays(last, d) > PAYDAY_TOLERANCE_DAYS;
  if (period) {
    let due = toDay(last) - ((((toDay(last) - start) % period) + period) % period);
    while (!clear(businessDayOnOrBefore(fromDay(due)))) due += period;
    return { date: businessDayOnOrBefore(fromDay(due)), countFrom: fromDay(due) };
  }
  return { date: anchorDates(anchors, last).find(clear)!, countFrom: null };
}

/** The deposits that landed where the cadence puts a payday. */
function onSchedule(dates: string[], { cadence, anchors, start }: Shape): string[] {
  const period = periodOf(cadence);
  return dates.filter((d) => (period ? gridGap(d, start, period) : nearestAnchorGap(d, anchors)) <= PAYDAY_TOLERANCE_DAYS);
}

/** Steady: three or more on schedule, and next to no others. One off-cycle deposit (a correction, a payout) doesn't undo a run. */
function isSteady(dates: string[], onTime: string[], shape: Shape): boolean {
  return onTime.length >= MIN_DEPOSITS && onTime.length / dates.length >= (periodOf(shape.cadence) ? 0.66 : 0.8);
}

/** One payer's deposits as a paycheque, counting those within `tolerance` of the median amount. */
function readRun(label: string, rows: IncomeDeposit[], tolerance: number, today: string): Paycheque | null {
  const mid = median(rows.map((r) => r.amount));
  const fit = rows.filter((r) => Math.abs(r.amount - mid) <= mid * tolerance).sort((a, b) => a.date.localeCompare(b.date) || b.amount - a.amount);
  // Deposits a day or two apart (a split cheque, an expense claim) are one payday, as the bigger.
  const paydays: IncomeDeposit[] = [];
  for (const r of fit) {
    const prev = paydays.at(-1);
    if (!prev || gapDays(prev.date, r.date) > PAYDAY_TOLERANCE_DAYS) paydays.push(r);
    else if (r.amount > prev.amount) paydays[paydays.length - 1] = r;
  }
  const recent = paydays.slice(-6);
  if (recent.length < MIN_DEPOSITS) return null;
  const dates = recent.map((r) => r.date);
  const shape = classify(dates);
  if (!shape) return null;

  const onTime = onSchedule(dates, shape);
  const { date: nextDate, countFrom } = nextAfter(onTime.at(-1) ?? dates.at(-1)!, shape);
  const overdue = gapDays(nextDate, today) > PAYDAY_TOLERANCE_DAYS;
  return {
    accountId: recent.at(-1)!.accountId,
    label,
    cadence: shape.cadence,
    amount: Math.round(median(recent.slice(-MIN_DEPOSITS).map((r) => r.amount))),
    lastDate: dates.at(-1)!,
    nextDate,
    confident: isSteady(dates, onTime, shape) && !overdue,
    depositIds: recent.map((r) => r.id),
    dates,
    anchors: shape.anchors,
    countFrom,
  };
}

/** The strict reading, unless only the wider amounts make a steady run. */
function readPayer(label: string, rows: IncomeDeposit[], today: string): Paycheque | null {
  const strict = readRun(label, rows, AMOUNT_TOLERANCE, today);
  if (strict?.confident) return strict;
  const wide = readRun(label, rows, WIDE_AMOUNT_TOLERANCE, today);
  return wide?.confident ? wide : (strict ?? wide);
}

const labelOf = (d: IncomeDeposit) => ruleTargetFor(d)?.label ?? d.name;

/**
 * An unsteady payer read again with deposits that are probably the same pay:
 * the same payer under another form of its name, in another account or
 * marked a transfer; then anything of a similar amount in the same account.
 */
function fillGaps(p: Paycheque, all: IncomeDeposit[], today: string): Paycheque {
  const key = normalizeMerchantKey(p.label);
  const samePayer = all.filter((d) => sameMerchant(key, normalizeMerchantKey(labelOf(d))));
  const byName = readPayer(p.label, samePayer, today);
  if (byName?.confident) return byName;
  const ids = new Set(samePayer.map((d) => d.id));
  const similar = all.filter((d) => !ids.has(d.id) && d.evidence !== "transfer" && d.accountId === p.accountId && Math.abs(d.amount - p.amount) <= p.amount * AMOUNT_TOLERANCE);
  const byAmount = similar.length ? readPayer(p.label, [...samePayer, ...similar], today) : null;
  return byAmount?.confident ? byAmount : p;
}

const perMonth = (p: Paycheque) => p.amount * (p.cadence === "weekly" ? 52 / 12 : p.cadence === "biweekly" ? 26 / 12 : p.cadence === "semimonthly" ? 2 : 1);

/** Every payer with a cadence, most money a month first. */
export function detectPaycheques(deposits: IncomeDeposit[], today: string): Paycheque[] {
  const usable = deposits.filter((d) => d.amount > 0 && d.date <= today && !NOT_PAY.test(`${d.merchantName ?? ""} ${d.name}`));
  const filed = usable.filter((d) => d.isPay);
  // Filed as pay beats every guess: the rest can only fill gaps.
  const all = filed.length ? usable.map((d) => ({ ...d, evidence: d.isPay ? undefined : (d.evidence ?? "other") })) : usable;
  const payers = new Map<string, { label: string; accounts: Map<string, IncomeDeposit[]> }>();
  for (const d of all) {
    if (d.evidence) continue;
    const label = labelOf(d);
    const payer = payers.get(label.toLowerCase()) ?? { label, accounts: new Map<string, IncomeDeposit[]>() };
    payer.accounts.set(d.accountId, [...(payer.accounts.get(d.accountId) ?? []), d]);
    payers.set(label.toLowerCase(), payer);
  }

  const found: Paycheque[] = [];
  for (const { label, accounts } of payers.values()) {
    const each = [...accounts.values()].map((rows) => readPayer(label, rows, today)).filter((p) => p != null);
    if (each.some((p) => p.confident)) {
      found.push(...each);
      continue;
    }
    // Pay that moved to another account (or a reconnected bank) is only steady across both.
    const best = (accounts.size > 1 ? readPayer(label, [...accounts.values()].flat(), today) : null) ?? each[0];
    if (best) found.push(best.confident ? best : fillGaps(best, all, today));
  }
  // One employer can arrive under unrelated names: everything filed as pay, read as one.
  if (filed.length && !found.some((p) => p.confident)) {
    const together = readPayer(labelOf([...filed].sort((a, b) => a.date.localeCompare(b.date)).at(-1)!), filed, today);
    if (together?.confident) return [together];
  }
  return found.sort((a, b) => perMonth(b) - perMonth(a));
}

/** The paycheque that sets payday: the biggest confident one, unless it's small change beside a bigger payer that looks unsteady. */
export function primaryPaycheque(found: Paycheque[]): Paycheque | null {
  const p = found.find((f) => f.confident);
  return p && perMonth(p) >= perMonth(found[0]!) * SIDE_INCOME_SHARE ? p : null;
}

export const CADENCE_LABEL: Record<PaychequeCadence, string> = {
  weekly: "every week",
  biweekly: "every other week",
  semimonthly: "twice a month",
  monthly: "every month",
};
