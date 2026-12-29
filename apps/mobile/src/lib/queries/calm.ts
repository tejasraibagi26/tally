import { useMutation, useQuery } from "@tanstack/react-query";
import { apiFetch, apiGet, apiPut } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";
import type { GoalProjection } from "@tally/core/goalMath";
import type { DateMoveReason } from "@tally/core/goalPath";
import type { CategoryMonths } from "@tally/core/spendingRoom";
import type { GoalSummary } from "@/lib/queries/goals";

/* What the new look's own screens read (apps/web/lib/goalPath.ts and spendingRoom.ts). */

export interface PathMonth {
  month: string;
  saved: number;
  /** Net worth's change that saving doesn't explain: markets, interest, debt. Null before net worth was tracked. */
  other: number | null;
}

export interface GoalPath {
  today: string;
  aim: { goal: NonNullable<GoalSummary["goal"]>; p: GoalProjection; arrives: string | null } | null;
  move: (DateMoveReason & { added: number; paceThen: number }) | null;
  months: PathMonth[];
  points: { asOfDate: string; net: number }[];
}

export const useGoalPath = () => useQuery({ queryKey: ["goal-path"], queryFn: () => apiGet<GoalPath>("/api/goal-path") });

export const useSpendingRoom = () =>
  useQuery({ queryKey: ["spending-room"], queryFn: () => apiGet<{ rows: CategoryMonths[] }>("/api/spending-room"), select: (d) => d.rows });

// Both are read from data other screens change. Rather than have every one of
// those changes name them, they refresh whenever one of their sources does.
const SOURCES = new Set<unknown>(["transactions", "transaction", "budgets", "accounts", "overview", "goal"]);
let due = false;
queryClient.getQueryCache().subscribe((e) => {
  if (due || e.type !== "updated" || !SOURCES.has(e.query.queryKey[0])) return;
  const changed = e.action.type === "invalidate" || (e.action.type === "success" && e.action.manual && e.query.queryKey[0] === "goal");
  if (!changed) return;
  due = true;
  setTimeout(() => {
    due = false;
    for (const key of ["goal-path", "spending-room"]) void queryClient.invalidateQueries({ queryKey: [key] });
  }, 0);
});

export interface PlannedBudget {
  previous: number | null;
  seeded: boolean;
}

const refreshBudgets = () => queryClient.invalidateQueries({ queryKey: ["budgets"] });

/** "Make this my January budget": one category's budget for next month. */
export const usePlanBudget = () =>
  useMutation({
    mutationFn: (input: { categoryId: string; amount: number }) => apiPut<PlannedBudget>("/api/budgets/plan", input),
    onSuccess: refreshBudgets,
  });

/** Its undo, with what the save returned. */
export const useUndoPlan = () =>
  useMutation({
    mutationFn: (input: { categoryId: string } & PlannedBudget) => apiFetch<{ ok: true }>("/api/budgets/plan", { method: "DELETE", body: JSON.stringify(input) }),
    onSuccess: refreshBudgets,
  });
