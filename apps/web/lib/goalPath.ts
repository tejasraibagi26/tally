import { cashFlowTrend } from "@/lib/analytics";
import { goalSummary, type GoalRow, type GoalSummary } from "@/lib/goals";
import { netWorthTrend, type NetWorthPoint } from "@/lib/networth";
import { todayFor } from "@/lib/userTimezone";
import { shiftDateByMonths, shiftMonth } from "@tally/core/budgetMath";
import { netWorthPace, projectGoal, type GoalProjection } from "@tally/core/goalMath";
import { arrivalDate, explainMove, type DateMoveReason } from "@tally/core/goalPath";

const MONTHS = 6;

export interface PathMonth {
  month: string;
  saved: number;
  /** Net worth's change that saving doesn't explain: markets, interest, debt. Null before net worth was tracked. */
  other: number | null;
}

export interface GoalPath {
  today: string;
  summary: GoalSummary | null;
  /** The goal being worked towards: this year's, or the next once this one is reached or over. */
  aim: { goal: GoalRow; p: GoalProjection; arrives: string | null } | null;
  /** How that date moved over the last month, with the figures behind it. */
  move: (DateMoveReason & { added: number; paceThen: number }) | null;
  months: PathMonth[];
  points: NetWorthPoint[];
}

export async function goalPath(userId: string): Promise<GoalPath> {
  const today = await todayFor(userId);
  const [summary, points, cash] = await Promise.all([goalSummary(userId), netWorthTrend(userId, 400), cashFlowTrend(userId, MONTHS)]);
  const netBefore = (date: string) => points.filter((p) => p.asOfDate < date).at(-1)?.net ?? null;

  const months = cash.map((m) => {
    const start = netBefore(m.month);
    const end = netBefore(shiftMonth(m.month, 1));
    const saved = m.income - m.spend;
    return { month: m.month, saved, other: start != null && end != null ? end - start - saved : null };
  });

  let aim: GoalPath["aim"] = null;
  let move: GoalPath["move"] = null;
  if (summary) {
    let goal = summary.goal;
    let p = summary.projection;
    if ((p.status === "reached" || p.status === "ended") && summary.next) {
      goal = summary.next;
      const start = goal.startDate > today ? p.current : goal.startCents;
      p = projectGoal({ target: goal.targetCents, start, current: p.current, deadline: goal.deadline, today, pace: p.pace, saving: p.saving });
    }
    aim = { goal, p, arrives: arrivalDate(today, p.current, goal.targetCents, p.pace) };

    const then = shiftDateByMonths(today, -1);
    const known = points.filter((pt) => pt.asOfDate <= then);
    const pace = netWorthPace(known, then);
    const netThen = known.at(-1)?.net;
    if (pace != null && netThen != null) {
      const why = explainMove({ today, then, target: goal.targetCents, net: p.current, netThen, pace: p.pace, paceThen: pace });
      move = why && { ...why, added: p.current - netThen, paceThen: pace };
    }
  }
  return { today, summary, aim, move, months, points };
}
