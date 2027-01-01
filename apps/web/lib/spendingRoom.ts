import { and, eq, gte, isNull, lt, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { categoryRollupMap, getBudgetsForMonth, rolledUpSpend, spendByCategory } from "@/lib/budgets";
import { fixedCostIds } from "@/lib/fixedCosts";
import { userCategories } from "@/lib/userCategories";
import { currentMonthFor } from "@/lib/userTimezone";
import { shiftMonth } from "@tally/core/budgetMath";
import { savingRoom } from "@tally/core/goalPath";
import type { CategoryMonths } from "@tally/core/spendingRoom";

/** Months shown per category, the one in progress included. */
const MONTHS = 6;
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
  const [rollup, fixedIds, cats, budgetRows, [first], ...spends] = await Promise.all([
    categoryRollupMap(userId),
    fixedCostIds(userId, current),
    db.select({ id: uc.id, name: uc.name, kind: uc.kind, colorSlot: uc.colorSlot }).from(uc).where(or(isNull(uc.userId), eq(uc.userId, userId))),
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

  const build = (id: string, name: string, colorSlot: number, spendIn: (m: Map<string, number>) => number, line?: (typeof lines)[number]): CategoryMonths => {
    const months = list.map((month, i) => ({ month, spend: spendIn(spends[i]!) })).filter((m) => m.month >= firstFull || m.month === current);
    const full = months.slice(0, -1);
    const room = savingRoom(full.map((m) => m.spend));
    return {
      id,
      name,
      colorSlot,
      spent: months.at(-1)!.spend,
      budget: line ? line.amount + line.rolloverFromPrior : null,
      amounts: { last: amountIn(id, shiftMonth(current, -1)), now: amountIn(id, current), next: amountIn(id, shiftMonth(current, 1)) },
      // A budget that covers a fixed cost is left alone as a whole: the room in it can't be told apart.
      fixed: fixedIds.has(id) || (line != null && (rollup.get(id) ?? []).some((c) => fixedIds.has(c) && spends.some((m) => (m.get(c) ?? 0) > 0))),
      months,
      room: room && { ...room, lowMonth: full[room.lowIndex]!.month },
    };
  };

  const covered = new Set(lines.flatMap((l) => rollup.get(l.categoryId) ?? [l.categoryId]));
  return [
    ...lines.map((l) => build(l.categoryId, l.categoryName, l.colorSlot, (m) => rolledUpSpend(m, rollup, l.categoryId), l)),
    ...cats
      .filter((c) => c.kind === "expense" && !covered.has(c.id) && spends.some((m) => (m.get(c.id) ?? 0) > 0))
      .map((c) => build(c.id, c.name, c.colorSlot, (m) => m.get(c.id) ?? 0)),
  ].sort((a, b) => b.spent - a.spent || a.name.localeCompare(b.name));
}
