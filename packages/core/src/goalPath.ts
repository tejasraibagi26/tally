/**
 * When a goal is reached at a given pace, how that date has moved, and what
 * spending less would do to it. goalMath answers "will you make it by the
 * deadline"; this answers "when do you get there". Pure, dates as YYYY-MM-DD
 * in the user's zone, money in cents.
 */
import { PACE_MONTHS } from "./goalMath";

const DAY_MS = 86_400_000;
const MONTH_DAYS = 365.25 / 12;
/** Past this, a date says "not at this pace" rather than anything useful. */
const MAX_MONTHS = 40 * 12;

const days = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);

/** The day `target` is reached at `pace` a month. Null when the pace never gets there, or takes over 40 years. */
export function arrivalDate(today: string, current: number, target: number, pace: number | null): string | null {
  if (current >= target) return today;
  if (pace == null || pace <= 0) return null;
  const months = (target - current) / pace;
  if (months > MAX_MONTHS) return null;
  return new Date(Date.parse(`${today}T00:00:00Z`) + Math.ceil(months * MONTH_DAYS) * DAY_MS).toISOString().slice(0, 10);
}

/** "2 months early", "3 weeks late", "right on time". */
export function timeliness(arrives: string, deadline: string): string {
  const late = days(deadline, arrives);
  if (Math.abs(late) < 7) return "right on time";
  return `${spanLabel(late)} ${late > 0 ? "late" : "early"}`;
}

/** A length of time in the unit someone would say: weeks up to two months, then months. */
export function spanLabel(dayCount: number): string {
  const n = Math.abs(dayCount);
  const [count, unit] = n < 60 ? [Math.max(1, Math.round(n / 7)), "week"] : [Math.round(n / MONTH_DAYS), "month"];
  return `${count} ${unit}${count === 1 ? "" : "s"}`;
}

/** How far a date moved, or null when it's within a few days of where it was. */
export function dateMove(was: string, now: string): { span: string; later: boolean } | null {
  const d = days(was, now);
  return Math.abs(d) < 4 ? null : { span: spanLabel(d), later: d > 0 };
}

export interface DateMoveReason {
  span: string;
  later: boolean;
  /** month: the last month itself was above or below the usual one. pace: the usual month changed. */
  cause: "month" | "pace";
}

/**
 * How the arrival date moved over a month, and which of the two things that
 * move it did most: how much the last month added, or a different usual month.
 */
export function explainMove(input: { today: string; then: string; target: number; net: number; netThen: number; pace: number | null; paceThen: number | null }): DateMoveReason | null {
  const { today, then, target, net, netThen, pace, paceThen } = input;
  const was = arrivalDate(then, netThen, target, paceThen);
  const now = arrivalDate(today, net, target, pace);
  const oldPace = arrivalDate(today, net, target, paceThen);
  if (!was || !now || !oldPace) return null;
  const move = dateMove(was, now);
  if (!move) return null;
  const sign = move.later ? 1 : -1;
  return { ...move, cause: sign * days(was, oldPace) >= sign * days(oldPace, now) ? "month" : "pace" };
}

const STEPS = [100_000, 250_000, 500_000, 1_000_000, 2_500_000, 5_000_000, 10_000_000, 25_000_000, 50_000_000, 100_000_000];

/** Up to three round-number stops between here and the goal, none right beside either end. */
export function checkpoints(current: number, target: number): number[] {
  const gap = target - current;
  if (gap <= 0) return [];
  const step = STEPS.find((s) => gap / s <= 4) ?? 10 ** Math.ceil(Math.log10(gap / 4));
  const out: number[] = [];
  for (let v = Math.ceil((current + gap * 0.1) / step) * step; v < target - gap * 0.1; v += step) out.push(v);
  return out.slice(0, 3);
}

export interface SavingRoom {
  /** Average of the last PACE_MONTHS full months. */
  usual: number;
  /** The lowest full month, and its place in the list given. */
  low: number;
  lowIndex: number;
  /** usual − low: what going back to that month would free up. */
  room: number;
}

/**
 * What a category could give back, judged only by the person's own months.
 * `full` is full months, oldest first. Null with under three months, or when
 * a month had no spending: a trip or a yearly bill has no "usual month".
 */
export function savingRoom(full: number[]): SavingRoom | null {
  if (full.length < PACE_MONTHS || full.some((v) => v <= 0)) return null;
  const usual = Math.round(full.slice(-PACE_MONTHS).reduce((s, v) => s + v, 0) / PACE_MONTHS);
  const low = Math.min(...full);
  return { usual, low, lowIndex: full.lastIndexOf(low), room: Math.max(0, usual - low) };
}

export interface PathShape {
  /** First day drawn, and the last one on the axis. */
  from: string;
  end: string;
  /** Net worth so far, ending today. Every x and y is 0-1, from the top left. */
  past: { x: number; y: number }[];
  today: { x: number; y: number };
  /** The goal's own height. */
  goalY: number;
  /** The deadline; null when it's past the right edge. */
  dueX: number | null;
  /** Where today's pace meets the goal; null when it never does. Past 1 when it's off the edge. */
  arriveX: number | null;
  stops: { value: number; x: number; y: number }[];
}

/** The goal chart's geometry: a year of net worth, then the road ahead at today's pace. Null with too little to draw. */
export function pathShape(input: { today: string; points: { asOfDate: string; net: number }[]; current: number; target: number; deadline: string; arrives: string | null }): PathShape | null {
  const { today, points, current, target, deadline, arrives } = input;
  const t = (d: string) => Date.parse(`${d}T00:00:00Z`);
  const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  const yearAgo = iso(t(today) - 365 * DAY_MS);
  const past = points.filter((p) => p.asOfDate >= yearAgo);
  if (points.length < 2 || past.length === 0) return null;
  const from = past[0]!.asOfDate;
  const end = Math.max(t(deadline), arrives ? t(arrives) : 0);
  // A goal decades out would squash the past to nothing; the road ahead then runs off the edge.
  const span = Math.min(end - t(today), 8 * (t(today) - t(from)));
  const t0 = t(from);
  const t1 = t(today) + span * 1.06 + DAY_MS;
  const lows = Math.min(...past.map((p) => p.net), current);
  const lo = lows - (target - lows) * 0.08;
  const x = (ms: number) => (ms - t0) / (t1 - t0);
  const y = (v: number) => 1 - (v - lo) / (target - lo);
  const now = { x: x(t(today)), y: y(current) };
  const at = (v: number) => t(today) + ((v - current) / (target - current)) * (t(arrives!) - t(today));
  return {
    from,
    end: iso(Math.min(end, t1)),
    past: [...past.map((p) => ({ x: x(t(p.asOfDate)), y: y(p.net) })), now],
    today: now,
    goalY: y(target),
    dueX: t(deadline) < t1 ? x(t(deadline)) : null,
    arriveX: arrives ? x(t(arrives)) : null,
    stops: arrives ? checkpoints(current, target).filter((v) => at(v) < t1).map((v) => ({ value: v, x: x(at(v)), y: y(v) })) : [],
  };
}
