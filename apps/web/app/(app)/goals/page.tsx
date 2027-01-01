import { requireUserId } from "@/lib/session";
import { GoalsTabs } from "@/components/goals/GoalsTabs";
import { GoalPlan } from "@/components/calm/GoalPlan";
import { calmLook } from "@/lib/lookServer";
import { YearEndGoal } from "@/components/goals/YearEndGoal";
import { RetirementGoal } from "@/components/fire/RetirementGoal";

export const metadata = { title: "Goals · Tally" };

/**
 * Goals: the year-end net worth goal and the early-retirement planner, one
 * page with a tab each (web v2.13.0 folded /fire in). ?view=retirement
 * picks the planner; ?start=zero plans it from $0 with nothing invested.
 * The calm look has its own goal page, where ?by= and ?to= fill in a new date
 * or amount.
 */
export default async function GoalsPage({ searchParams }: { searchParams: Promise<{ view?: string; start?: string; by?: string; to?: string }> }) {
  const userId = await requireUserId();
  const { view, start, by, to } = await searchParams;
  if (view === "retirement") {
    return <RetirementGoal userId={userId} startFromZero={start === "zero"} tabs={<GoalsTabs active="retirement" />} />;
  }
  if (await calmLook()) {
    return <GoalPlan userId={userId} by={by && /^\d{4}-\d{2}-\d{2}$/.test(by) ? by : undefined} to={to && /^\d{1,15}$/.test(to) ? Number(to) : undefined} />;
  }
  return <YearEndGoal userId={userId} tabs={<GoalsTabs active="year" />} />;
}
