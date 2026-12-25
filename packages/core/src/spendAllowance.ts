/**
 * "You can spend": the one daily figure on Overview. A month's budget and
 * the cash that has to last until payday each allow a different amount a
 * day; showing both left people to work out which one counts. The lower one
 * does, so the card shows that and says which limit it is.
 *
 * Pure: callers pass the budget summary (budgetView) and safe to spend.
 */
import type { MonthSummary } from "./budgetView";
import type { SafeToSpend } from "./safeToSpend";

export type SpendLimit = "budget" | "cash";

export interface SpendAllowance {
  /** Cents a day in whole dollars, 0 when the limit is used up. */
  perDay: number;
  limit: SpendLimit;
  /** ok: something left · spent: the budget is used up · short: cash won't cover what's due. */
  state: "ok" | "spent" | "short";
  /** Short only: how much is missing, cents. */
  shortBy: number;
  /** The limit in a sentence, then the other one. */
  reason: string;
  other: string | null;
}

function shortDay(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
}

function dayWord(n: number): string {
  return `${n} day${n === 1 ? "" : "s"}`;
}

const wholeDollars = (cents: number) => Math.floor(cents / 100) * 100;

type Safe = Pick<SafeToSpend, "amount" | "perDay" | "window" | "payday" | "cash">;

export function spendAllowance(budget: MonthSummary | null, safe: Safe | null, formatMoney: (cents: number) => string): SpendAllowance | null {
  const b = budget && budget.budgeted > 0 && budget.daysLeft != null && budget.daysLeft > 0 ? budget : null;
  const c = safe && safe.cash.length > 0 ? safe : null;
  if (!b && !c) return null;

  const until = c ? (c.payday.source === "month_end" ? `month end, ${shortDay(c.window.end)}` : `payday, ${shortDay(c.payday.date)}`) : "";
  const budgetLine = b ? (b.left > 0 ? `${formatMoney(b.left)} left for ${dayWord(b.daysLeft!)}` : b.left === 0 ? "spent in full this month" : `${formatMoney(-b.left)} over this month`) : null;
  const cashLine = c ? `${formatMoney(Math.max(0, c.amount))} until ${until}` : null;

  if (c && c.amount < 0) {
    return {
      perDay: 0,
      limit: "cash",
      state: "short",
      shortBy: -c.amount,
      reason: `Cash won't cover what's due before ${until}.`,
      other: budgetLine && `Budget: ${budgetLine}.`,
    };
  }

  const budgetPerDay = b ? wholeDollars(b.perDay ?? 0) : null;
  const cashPerDay = c ? wholeDollars(c.perDay ?? 0) : null;
  const byBudget = budgetPerDay != null && (cashPerDay == null || budgetPerDay <= cashPerDay);
  const perDay = byBudget ? budgetPerDay! : cashPerDay!;
  return byBudget
    ? { perDay, limit: "budget", state: b!.left > 0 ? "ok" : "spent", shortBy: 0, reason: `Your budget is the limit: ${budgetLine}.`, other: cashLine && `Safe to spend: ${cashLine}.` }
    : { perDay, limit: "cash", state: c!.amount > 0 ? "ok" : "spent", shortBy: 0, reason: `Your cash is the limit: ${cashLine}.`, other: budgetLine && `Budget: ${budgetLine}.` };
}
