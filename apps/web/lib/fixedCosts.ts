import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { categoryRollupMap } from "@/lib/budgets";
import { listUserCategories } from "@/lib/userCategories";
import { isFixedCost } from "@tally/core/fixedCosts";

/**
 * Every category not to suggest saving on: fixed costs by what they are
 * (@tally/core/fixedCosts), and whatever sits in a budget the user marked as
 * a fixed amount that month.
 */
export async function fixedCostIds(userId: string, month: string): Promise<Set<string>> {
  const [cats, rollup, marked] = await Promise.all([
    listUserCategories(userId),
    categoryRollupMap(userId),
    db
      .select({ id: schema.budgets.categoryId })
      .from(schema.budgets)
      .where(and(eq(schema.budgets.userId, userId), eq(schema.budgets.month, month), eq(schema.budgets.isFixedAmount, true))),
  ]);
  const slugOf = new Map(cats.map((c) => [c.id, c.slug]));
  return new Set([
    ...cats.filter((c) => isFixedCost({ slug: c.slug, name: c.name, custom: c.userId != null, parentSlug: c.parentId && slugOf.get(c.parentId) })).map((c) => c.id),
    ...marked.flatMap((m) => rollup.get(m.id) ?? [m.id]),
  ]);
}
