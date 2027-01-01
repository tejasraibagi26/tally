/**
 * Year-end goals (Tally Pop only): one net worth target and a deadline,
 * projected from the pace net worth actually moved at. Shared by web,
 * mobile, the off-track alert and the monthly recap so they always agree.
 * Pure -- callers pass "today" as YYYY-MM-DD in the user's zone.
 */

const DAY_MS = 86_400_000;
/** Average days in a month, for turning day counts into months. */
const MONTH_DAYS = 365.25 / 12;
/** How many full months the pace averages over (fixed, no setting). */
export const PACE_MONTHS = 3;

function days(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

/** Months from today to the deadline, fractional; 0 once it has passed. */
export function monthsLeft(today: string, deadline: string): number {
  return Math.max(0, days(today, deadline) / MONTH_DAYS);
}

/** Dec 31 of today's year, or of next year in December, when there's no time left to work towards this one. */
export function defaultDeadline(today: string): string {
  return `${Number(today.slice(0, 4)) + (today.slice(5, 7) === "12" ? 1 : 0)}-12-31`;
}

function lastDayOfMonth(month: string, back: number): string {
  // Last day of the month `back` months before `month`'s (YYYY-MM-..).
  const y = Number(month.slice(0, 4));
  const m = Number(month.slice(5, 7)) - 1 - back;
  return new Date(Date.UTC(y, m + 1, 0)).toISOString().slice(0, 10);
}

export interface NetWorthPointInput {
  asOfDate: string;
  net: number;
}

/** The last PACE_MONTHS full months, end to end, when net worth goes back that far. */
function fullMonths(sorted: NetWorthPointInput[], today: string) {
  const at = (date: string) => sorted.filter((p) => p.asOfDate <= date).at(-1);
  const end = at(lastDayOfMonth(today, 1));
  const start = at(lastDayOfMonth(today, 1 + PACE_MONTHS));
  return end && start && days(start.asOfDate, end.asOfDate) >= 28 * PACE_MONTHS ? { start, end } : null;
}

/** The first day netWorthPace counts from when there's less than PACE_MONTHS full months; null when it has them all. */
export function paceSince(points: NetWorthPointInput[], today: string): string | null {
  const sorted = [...points].sort((a, b) => a.asOfDate.localeCompare(b.asOfDate));
  return fullMonths(sorted, today) ? null : (sorted[0]?.asOfDate ?? null);
}

/**
 * Average monthly change in net worth over the last PACE_MONTHS full months:
 * net worth at the end of last month minus PACE_MONTHS months before that.
 * With less history, the change across what there is (at least 28 days),
 * scaled to a month. Null when there isn't enough to say.
 */
export function netWorthPace(points: NetWorthPointInput[], today: string): number | null {
  const sorted = [...points].sort((a, b) => a.asOfDate.localeCompare(b.asOfDate));
  const full = fullMonths(sorted, today);
  if (full) return (full.end.net - full.start.net) / PACE_MONTHS;
  const first = sorted[0];
  const last = sorted.at(-1);
  if (!first || !last) return null;
  const span = days(first.asOfDate, last.asOfDate);
  if (span < 28) return null;
  return ((last.net - first.net) / span) * MONTH_DAYS;
}

/** Average income − spend over the last PACE_MONTHS full months (the saving part of the pace). */
export function savingPace(months: { month: string; income: number; spend: number }[], today: string): number | null {
  const current = `${today.slice(0, 7)}-01`;
  const full = months.filter((m) => m.month < current).slice(-PACE_MONTHS);
  if (full.length === 0) return null;
  return full.reduce((s, m) => s + (m.income - m.spend), 0) / full.length;
}

export type GoalStatus = "reached" | "on_track" | "off_track" | "unknown" | "ended";

export interface GoalProjection {
  current: number;
  target: number;
  /** target − current, never below 0. */
  gap: number;
  /** 0..1 of the way from the start value to the target. */
  progress: number;
  monthsLeft: number;
  /** What it takes from here: gap ÷ months left (null once the deadline passes). */
  neededPerMonth: number | null;
  /** Net worth's own monthly pace (null without enough history). */
  pace: number | null;
  /** The part of the pace that is income − spend; the rest is markets and debt paydown. */
  saving: number | null;
  /** current + pace × months left (null without a pace). */
  projected: number | null;
  status: GoalStatus;
  /** Off track: how much more per month closes the gap. */
  shortBy: number | null;
}

export function projectGoal(input: {
  target: number;
  start: number;
  current: number;
  deadline: string;
  today: string;
  pace: number | null;
  saving: number | null;
}): GoalProjection {
  const { target, start, current, deadline, today, pace, saving } = input;
  const left = monthsLeft(today, deadline);
  const gap = Math.max(0, target - current);
  const span = target - start;
  const progress = span > 0 ? Math.min(1, Math.max(0, (current - start) / span)) : current >= target ? 1 : 0;
  const projected = pace == null ? null : current + pace * left;
  const neededPerMonth = left > 0 ? gap / left : null;
  let status: GoalStatus;
  if (current >= target) status = "reached";
  else if (left === 0) status = "ended";
  else if (projected == null) status = "unknown";
  else status = projected >= target ? "on_track" : "off_track";
  const shortBy = status === "off_track" && neededPerMonth != null && pace != null ? Math.max(0, neededPerMonth - pace) : null;
  return { current, target, gap, progress, monthsLeft: left, neededPerMonth, pace, saving, projected, status, shortBy };
}

/**
 * Under this many months to the deadline, "a month" stops being a useful
 * unit: a $638 gap with a week to go works out to $3,200 a month. Every
 * surface then says the whole gap and the days left instead.
 */
export const NEAR_DEADLINE_MONTHS = 2;

/** Days to the deadline, counting today, like every other "days left" in Tally. 0 once it has passed. */
export function goalDaysLeft(p: Pick<GoalProjection, "monthsLeft">): number {
  return p.monthsLeft > 0 ? Math.round(p.monthsLeft * MONTH_DAYS) + 1 : 0;
}

/**
 * The first day the off-track alert may go out: a month into the goal, so a
 * new one isn't judged only on months from before it. A goal set in December
 * for the next year counts from that Jan 1. Month ends clamp (Jan 31 → Feb 28).
 */
export function goalAlertsFrom(goal: { startDate: string; deadline: string }): string {
  const year = goal.deadline.slice(0, 4);
  const early = goal.startDate.slice(5, 7) === "12" && goal.startDate.slice(0, 4) < year;
  const start = early ? `${year}-01-01` : goal.startDate;
  const nextMonthEnd = lastDayOfMonth(start, -1);
  const sameDay = `${nextMonthEnd.slice(0, 7)}-${start.slice(8, 10)}`;
  return sameDay < nextMonthEnd ? sameDay : nextMonthEnd;
}

/** Still open, with too little time left for monthly amounts to mean much. */
export function isNearDeadline(p: Pick<GoalProjection, "monthsLeft" | "status">): boolean {
  return p.status !== "reached" && p.monthsLeft > 0 && p.monthsLeft < NEAR_DEADLINE_MONTHS;
}

/** What the goal needs a month, when that's worth saying: null once reached, ended or near the deadline. */
export function monthlyNeed(p: Pick<GoalProjection, "monthsLeft" | "status" | "neededPerMonth">): number | null {
  if (p.status === "reached" || isNearDeadline(p)) return null;
  return p.neededPerMonth;
}

/**
 * The day net worth last climbed to the target since the goal began, or
 * null. If it dipped under and came back, that's the day it came back, not
 * the first time; a dip it hasn't recovered from doesn't undo it.
 */
export function lastReached(points: { asOfDate: string; net: number }[], target: number, startDate: string): string | null {
  const since = points.filter((pt) => pt.asOfDate >= startDate);
  return since.filter((pt, i) => pt.net >= target && !(i > 0 && since[i - 1]!.net >= target)).at(-1)?.asOfDate ?? null;
}

/**
 * " Reached Oct 29.": the day from lastReached, to follow a sentence. A
 * date, not "63 days to spare", which read as 63 days left.
 */
export function reachedLine(reachedOn: string | null | undefined): string {
  if (!reachedOn) return "";
  const day = new Date(`${reachedOn}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return ` Reached ${day.replace(" ", "\u00a0")}.`; // the date stays on one line
}

/** The year the next goal is for: the one after this goal's, or this year if that has gone by. */
export function nextGoalYear(deadline: string, today: string): number {
  return Math.max(Number(deadline.slice(0, 4)) + 1, Number(today.slice(0, 4)));
}

/** From November on, a reached goal leads with next year's; before that, with raising this one. */
export function leadsWithNextGoal(deadline: string, today: string): boolean {
  return today >= `${deadline.slice(0, 4)}-11-01`;
}

/**
 * What "Not now" on a reached goal is remembered under: this goal at this
 * target, so raising it and passing it again asks again. From November the
 * card leads with next year's goal instead, which is asked separately.
 */
export function goalSkipKey(goal: { id: string; targetCents: number; deadline: string }, today: string): `goal-skip:${string}` {
  return `goal-skip:${goal.id}:${goal.targetCents}${leadsWithNextGoal(goal.deadline, today) ? ":next" : ""}`;
}

/** Where the target sits on a reached goal's bar, which runs from the start value to today's. 0..1. */
export function reachedMark(start: number, target: number, current: number): number {
  return current > start ? Math.min(1, Math.max(0, (target - start) / (current - start))) : 1;
}

/**
 * A target worth offering: where the current pace lands, or 5% up without a
 * growing one, rounded up to a figure someone would pick themselves.
 */
export function suggestTarget(input: { current: number; pace: number | null; months: number }): number | null {
  const { current, pace, months } = input;
  const raw = pace != null && pace > 0 ? current + pace * months : current + Math.abs(current) * 0.05;
  if (raw <= 0) return null;
  const step = Math.max(50_000, 10 ** Math.floor(Math.log10(raw)) / 20);
  const target = Math.ceil(raw / step) * step;
  return target > current ? target : target + step;
}

export interface CutInput {
  key: string;
  label: string;
  /** Average monthly spend over the last PACE_MONTHS full months, cents. */
  avgMonthly: number;
}

export interface Cut {
  key: string;
  label: string;
  avgMonthly: number;
  /** A fifth of the category's usual month, rounded to the dollar. */
  save: number;
}

/** Share of a category's usual month a suggested cut asks for. */
export const CUT_SHARE = 0.2;

/**
 * Where an off-track goal could find `need` more per month: the biggest
 * categories first, each trimmed by CUT_SHARE, until the need is covered
 * (at most three).
 */
export function suggestCuts(rows: CutInput[], need: number): Cut[] {
  if (need <= 0) return [];
  const out: Cut[] = [];
  let covered = 0;
  for (const r of [...rows].sort((a, b) => b.avgMonthly - a.avgMonthly)) {
    if (covered >= need || out.length === 3) break;
    const save = Math.round((r.avgMonthly * CUT_SHARE) / 100) * 100;
    if (save <= 0) continue;
    out.push({ ...r, save });
    covered += save;
  }
  return out;
}

/**
 * The "How it works" explainer on the Goals page (web GoalHowItWorks,
 * mobile GoalHowItWorksDialog), in order. Built from the constants above so
 * the words can't drift from the math.
 */
export const GOAL_HOW_IT_WORKS: { title: string; body: string }[] = [
  {
    title: "Your goal",
    body: "Pick a net worth to reach by Dec 31. Tally notes where you started, so the bar shows how far you've come.",
  },
  {
    title: "Your pace",
    body: `How much your net worth changed on average each month over the last ${PACE_MONTHS} full months. Recent enough to reflect how you're doing now, long enough that one big month doesn't swing it. With less history, Tally uses what it has (at least 4 weeks).`,
  },
  {
    title: "The projection",
    body: "Today's net worth plus your pace for every month left. If that lands at or above your goal, you're on track.",
  },
  {
    title: "When you're behind",
    body: `Tally shows how much more a month closes the gap and suggests trimming ${Math.round(CUT_SHARE * 100)}% from your biggest spending categories to find it, leaving out fixed costs like rent and utilities. Once your goal is a month old, you'll get at most one heads-up a month while you're off track.`,
  },
  {
    title: "What counts",
    body: "Everything in your net worth: cash, investments and debts. Market moves and paying down debt count toward the goal, not just what you save.",
  },
];
