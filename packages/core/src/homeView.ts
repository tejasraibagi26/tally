/**
 * The new look's Home and goal page, in words and figures: a label, the
 * number, and one thing to compare it with. Shared by web and mobile so both
 * say the same. Pure, dates as YYYY-MM-DD in the user's zone, money in cents.
 */
import type { MonthSummary } from "./budgetView";
import { isNearDeadline, paceSince, type GoalProjection } from "./goalMath";
import { arrivalDate, checkpoints } from "./goalPath";
import type { SafeToSpend } from "./safeToSpend";
import type { SpendAllowance } from "./spendAllowance";
import type { CategoryMonths } from "./spendingRoom";

const utc = (date: string, o: Intl.DateTimeFormatOptions) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { ...o, timeZone: "UTC" });
const monthYear = (date: string) => utc(date, { month: "long", year: "numeric" });
const monthDay = (date: string) => utc(date, { month: "short", day: "numeric" });
const shortDay = (date: string) => utc(date, { weekday: "short", month: "short", day: "numeric" });

/** "today", "yesterday", then the date. */
export function dayWord(date: string, today: string): string {
  const ago = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${date}T00:00:00Z`)) / 86_400_000);
  return ago === 0 ? "today" : ago === 1 ? "yesterday" : monthDay(date);
}

/** "At today's pace": when the goal is reached, or why there's no date. Null once its date has passed. */
export function paceAnswer(p: Pick<GoalProjection, "status" | "pace">, arrives: string | null): { text: string; tone: "good" | "late" | "none" } | null {
  if (p.status === "ended") return null;
  if (p.pace == null) return { text: "Not enough history yet", tone: "none" };
  if (!arrives) return { text: p.pace > 0 ? "Over 40 years away" : "Not getting closer", tone: "late" };
  return { text: monthYear(arrives), tone: p.status === "off_track" ? "late" : "good" };
}

/** What the pace is the average of: "over the last three full months", or since net worth was first tracked. */
export function paceBasis(points: { asOfDate: string; net: number }[], today: string): string {
  const since = paceSince(points, today);
  return since ? `since ${monthDay(since)}` : "over the last three full months";
}

export interface OnTimeWays {
  /** How much more it takes, and how often: a month, or in all when the deadline is near. */
  more: number;
  per: string;
  /** The end of the month today's pace gets there in; null when it never does. */
  date: string | null;
  later: string | null;
  /** Where today's pace lands; null when that's no higher than now. */
  target: number | null;
  lessBy: number;
}

/** What would put an off-track goal back on time, any one of them. Null when it isn't off track. */
export function waysToBeOnTime(p: GoalProjection, arrives: string | null, deadline: string): OnTimeWays | null {
  if (p.status !== "off_track" || p.projected == null || p.shortBy == null) return null;
  const lands = Math.floor(p.projected);
  const near = isNearDeadline(p);
  let date: string | null = null;
  let later: string | null = null;
  if (arrives) {
    const y = Number(arrives.slice(0, 4));
    const m = Number(arrives.slice(5, 7));
    date = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
    const n = (y - Number(deadline.slice(0, 4))) * 12 + m - Number(deadline.slice(5, 7));
    later = n <= 0 ? "Later the same month" : `${n} month${n === 1 ? "" : "s"} later`;
  }
  return {
    more: Math.ceil(near ? p.target - p.projected : p.shortBy),
    per: near ? `more by ${monthDay(deadline)}` : "more a month",
    date,
    later,
    target: lands > p.current ? lands : null,
    lessBy: p.target - lands,
  };
}

/** Round amounts between here and the goal, then the goal, each with the month today's pace reaches it. */
export function stopsOnTheWay(today: string, p: Pick<GoalProjection, "current" | "target" | "pace">): { cents: number; date: string }[] {
  if (p.current >= p.target) return [];
  return [...checkpoints(p.current, p.target), p.target].flatMap((cents) => {
    const date = arrivalDate(today, p.current, cents, p.pace);
    return date ? [{ cents, date }] : [];
  });
}

export interface MonthFact {
  key: "spent" | "left" | "perDay" | "income";
  label: string;
  cents: number;
  note: string;
  over?: boolean;
}

/** "This month": spent, left, what that is a day, and what came in. Leaves out what there's no answer for. */
export function monthFacts(
  { spent, income, budget, allowance, payday }: { spent: number; income: number; budget: MonthSummary | null; allowance: SpendAllowance | null; payday: SafeToSpend["payday"] | null },
  money: (cents: number) => string,
): MonthFact[] {
  const b = budget && budget.budgeted > 0 ? budget : null;
  const outside = b ? spent - b.spent : 0;
  const facts: MonthFact[] = [{ key: "spent", label: "Spent", cents: spent, note: !b ? "so far" : outside > 0 ? `${money(outside)} of it not in a budget` : `of ${money(b.budgeted)} budgeted` }];
  if (b) {
    const days = b.daysLeft ?? 0;
    facts.push(b.left < 0 ? { key: "left", label: "Over budget", cents: -b.left, note: `of ${money(b.budgeted)} budgeted`, over: true } : { key: "left", label: "Left to spend", cents: b.left, note: `${days} day${days === 1 ? "" : "s"} left` });
  }
  if (allowance) {
    facts.push(
      allowance.state === "short"
        ? { key: "perDay", label: "Cash is short", cents: allowance.shortBy, note: "for what's due before payday", over: true }
        : { key: "perDay", label: "You can spend", cents: allowance.perDay, note: allowance.limit === "budget" ? "a day, to stay in budget" : "a day, bills already set aside" },
    );
  }
  facts.push({ key: "income", label: "Came in", cents: income, note: payday && payday.source !== "month_end" ? `next pay ${shortDay(payday.date)}` : "so far" });
  return facts;
}

/** The budgets worth showing first: any that are over, then where the most has gone, then the biggest. */
export function budgetsToShow(rows: CategoryMonths[]): (CategoryMonths & { budget: number })[] {
  const over = (r: { spent: number; budget: number }) => Number(r.spent > r.budget);
  return rows.filter((r): r is CategoryMonths & { budget: number } => r.budget != null).sort((a, b) => over(b) - over(a) || b.spent - a.spent || b.budget - a.budget || a.name.localeCompare(b.name));
}

/** What was saved in each full month on record, oldest first. */
export function monthsSaved<T extends { saved: number }>(months: T[]): T[] {
  const full = months.slice(0, -1);
  const first = full.findIndex((m) => m.saved !== 0);
  return first < 0 ? [] : full.slice(first);
}
