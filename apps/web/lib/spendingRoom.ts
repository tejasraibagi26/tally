import { and, eq, gte, isNull, lt, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { categoryRollupMap, getBudgetsForMonth, rolledUpSpend, spendByCategory } from "@/lib/budgets";
import { userCategories } from "@/lib/userCategories";
import { currentMonthFor } from "@/lib/userTimezone";
import { shiftMonth } from "@tally/core/budgetMath";
import { savingRoom, type SavingRoom } from "@tally/core/goalPath";

/** Months shown per category, the one in progress included. */
const MONTHS = 6;
/** Room smaller than this isn't worth a suggestion, cents. */
const MIN_ROOM = 2000;

export interface CategoryMonths {
  id: string;
  name: string;
  /** This month so far. */
  spent: number;
  /** This month's budget, rollover included; null without one. */
  budget: number | null;
  /** Set amounts, for comparing one month's budget with the next. */
  amounts: { last: number | null; now: number | null; next: number | null };
  fixed: boolean;
  /** Oldest first, ending with this month; starts at the first full month on record. */
  months: { month: string; spend: number }[];
  /** Null when there's no usual month to compare with. */
  room: (SavingRoom & { lowMonth: string }) | null;
}

/**
 * Every category this month's money is in, one row per budget (its
 * subcategories included) plus any spending no budget covers, each with its
 * own recent months: what Spending lists and "Where you could save" is read
 * from.
 */
export async function categoryMonths(userId: string): Promise<CategoryMonths[]> {
  const current = await currentMonthFor(userId);
  const uc = userCategories(userId);
  // Budgets first: reading them fills in a new month (ensureMonthSeeded).
  const lines = await getBudgetsForMonth(userId, current);
  const list = Array.from({ length: MONTHS }, (_, i) => shiftMonth(current, i - MONTHS + 1));
  const [rollup, cats, budgetRows, [first], ...spends] = await Promise.all([
    categoryRollupMap(userId),
    db.select({ id: uc.id, name: uc.name, kind: uc.kind }).from(uc).where(or(isNull(uc.userId), eq(uc.userId, userId))),
    db
      .select({ categoryId: schema.budgets.categoryId, month: schema.budgets.month, amount: schema.budgets.amount })
      .from(schema.budgets)
      .where(and(eq(schema.budgets.userId, userId), gte(schema.budgets.month, shiftMonth(current, -1)), lt(schema.budgets.month, shiftMonth(current, 2)))),
    db.select({ date: sql<string | null>`min(${schema.transactions.postedDate})::text` }).from(schema.transactions).where(eq(schema.transactions.userId, userId)),
    ...list.map((m) => spendByCategory(userId, m)),
  ]);
  const amountIn = (id: string, month: string) => budgetRows.find((b) => b.categoryId === id && b.month === month)?.amount ?? null;
  // A bank connected mid-month leaves a part month, which would pass for a low one.
  const start = first?.date ?? current;
  const firstFull = start.slice(8) <= "03" ? `${start.slice(0, 7)}-01` : shiftMonth(`${start.slice(0, 7)}-01`, 1);

  const build = (id: string, name: string, spendIn: (m: Map<string, number>) => number, line?: (typeof lines)[number]): CategoryMonths => {
    const months = list.map((month, i) => ({ month, spend: spendIn(spends[i]!) })).filter((m) => m.month >= firstFull || m.month === current);
    const full = months.slice(0, -1);
    const room = savingRoom(full.map((m) => m.spend));
    return {
      id,
      name,
      spent: months.at(-1)!.spend,
      budget: line ? line.amount + line.rolloverFromPrior : null,
      amounts: { last: amountIn(id, shiftMonth(current, -1)), now: amountIn(id, current), next: amountIn(id, shiftMonth(current, 1)) },
      fixed: line?.isFixedAmount ?? false,
      months,
      room: room && { ...room, lowMonth: full[room.lowIndex]!.month },
    };
  };

  const covered = new Set(lines.flatMap((l) => rollup.get(l.categoryId) ?? [l.categoryId]));
  return [
    ...lines.map((l) => build(l.categoryId, l.categoryName, (m) => rolledUpSpend(m, rollup, l.categoryId), l)),
    ...cats
      .filter((c) => c.kind === "expense" && !covered.has(c.id) && spends.some((m) => (m.get(c.id) ?? 0) > 0))
      .map((c) => build(c.id, c.name, (m) => m.get(c.id) ?? 0)),
  ].sort((a, b) => b.spent - a.spent || a.name.localeCompare(b.name));
}

/** The next budget is lower than this month's: a cut that starts on the 1st. */
export const isPlannedCut = (c: CategoryMonths) => c.amounts.next != null && c.amounts.next !== c.amounts.now && c.room != null && c.amounts.next < c.room.usual;
/** This month's budget is lower than last month's: a cut being kept to now. */
export const isActiveCut = (c: CategoryMonths) => c.amounts.now != null && c.amounts.last != null && c.amounts.now < c.amounts.last;

/** What next month's lower budgets free up a month, against the usual month. */
export function plannedSaving(rows: CategoryMonths[], except?: string): number {
  return rows.filter((c) => c.id !== except && isPlannedCut(c)).reduce((s, c) => s + c.room!.usual - c.amounts.next!, 0);
}

/** Where there's room, biggest first: not a fixed bill, and not already being cut. */
export function savingIdeas(rows: CategoryMonths[]) {
  return rows
    .filter((c): c is CategoryMonths & { room: NonNullable<CategoryMonths["room"]> } => !!c.room && c.room.room >= MIN_ROOM && !c.fixed && !isPlannedCut(c) && !isActiveCut(c))
    .sort((a, b) => b.room.room - a.room.room);
}
