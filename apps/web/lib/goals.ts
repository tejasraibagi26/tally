import { and, asc, eq, isNull, lte } from "drizzle-orm";
import { db, schema } from "@/db";
import { cashFlowTrend, categoryBreakdown } from "@/lib/analytics";
import { fixedCostIds } from "@/lib/fixedCosts";
import { markAnnouncementSeen, seenAnnouncements } from "@/lib/announcements";
import { netWorthTrend } from "@/lib/networth";
import { getUserTimezone, todayFor } from "@/lib/userTimezone";
import { shiftMonth } from "@tally/core/budgetMath";
import { todayInZone } from "@tally/core/zonedDate";
import {
  PACE_MONTHS,
  defaultDeadline,
  lastReached,
  goalSkipKey,
  isNearDeadline,
  monthsLeft,
  netWorthPace,
  nextGoalYear,
  projectGoal,
  savingPace,
  suggestCuts,
  suggestTarget,
  type Cut,
  type GoalProjection,
} from "@tally/core/goalMath";

/**
 * Year-end goals (Tally Pop only; DESIGN.md §1a, the Year-End Goals spec):
 * one net worth goal in force per user, and next year's once it's set. The math is @tally/core/goalMath;
 * this file loads what it needs -- net worth history (current value and
 * pace), cash flow (the saving part) and category spend (suggested cuts).
 */
export interface GoalRow {
  id: string;
  targetCents: number;
  startCents: number;
  startDate: string;
  deadline: string;
}

export interface GoalSummary {
  goal: GoalRow;
  projection: GoalProjection;
  /** Off track only: where the shortfall could come from. */
  cuts: Cut[];
  /** The day net worth last climbed to the target; stays through a later dip. */
  reachedOn: string | null;
  /** Next year's goal, once set: it takes over on Jan 1 without replacing this one. */
  next: GoalRow | null;
  /** The year "Set your ... goal" is for, and a target to start from. */
  nextYear: number;
  suggestedNextCents: number | null;
  /** "Not now" was pressed on this reached goal: its buttons stay hidden while the goal runs. */
  skipped: boolean;
}

const goalColumns = {
  id: schema.goals.id,
  targetCents: schema.goals.targetCents,
  startCents: schema.goals.startCents,
  startDate: schema.goals.startDate,
  deadline: schema.goals.deadline,
};

/**
 * The goal in force and the one after it. In force: the earliest whose
 * deadline hasn't passed, or the last one to end when none is still open.
 */
export async function goalsInForce(userId: string, today: string): Promise<{ current: (GoalRow & { createdAt: Date }) | null; next: GoalRow | null }> {
  const rows = await db
    .select({ ...goalColumns, createdAt: schema.goals.createdAt })
    .from(schema.goals)
    .where(and(eq(schema.goals.userId, userId), isNull(schema.goals.archivedAt)))
    .orderBy(asc(schema.goals.deadline));
  const open = rows.findIndex((g) => g.deadline >= today);
  const i = open >= 0 ? open : rows.length - 1;
  const next = rows[i + 1];
  return { current: rows[i] ?? null, next: next ? pick(next) : null };
}

function pick({ id, targetCents, startCents, startDate, deadline }: GoalRow): GoalRow {
  return { id, targetCents, startCents, startDate, deadline };
}

export async function activeGoal(userId: string): Promise<GoalRow | null> {
  const { current } = await goalsInForce(userId, await todayFor(userId));
  return current && pick(current);
}

/** Average monthly spend over the last PACE_MONTHS full months, per category there's a choice about (lib/fixedCosts.ts). */
async function categoryAverages(userId: string, today: string) {
  const current = `${today.slice(0, 7)}-01`;
  const months = Array.from({ length: PACE_MONTHS }, (_, i) => shiftMonth(current, -(i + 1)));
  const fixed = await fixedCostIds(userId, current);
  const totals = new Map<string, { label: string; total: number }>();
  for (const rows of await Promise.all(months.map((m) => categoryBreakdown(userId, m)))) {
    for (const r of rows) {
      if (fixed.has(r.key)) continue;
      const prev = totals.get(r.key);
      totals.set(r.key, { label: r.label, total: (prev?.total ?? 0) + r.total });
    }
  }
  return [...totals.entries()].map(([key, v]) => ({ key, label: v.label, avgMonthly: Math.round(v.total / PACE_MONTHS) }));
}

export async function goalSummary(userId: string): Promise<GoalSummary | null> {
  const today = await todayFor(userId);
  const { current: row, next } = await goalsInForce(userId, today);
  if (!row) return null;
  const [points, cashFlow, timeZone, seen] = await Promise.all([netWorthTrend(userId, 400), cashFlowTrend(userId, PACE_MONTHS + 2), getUserTimezone(userId), seenAnnouncements(userId)]);
  const goal = pick(row);
  // A goal set in December for next year starts from where net worth stood
  // when that year began, not from the day it was typed in.
  if (goal.startDate > todayInZone(timeZone, row.createdAt)) {
    goal.startCents = points.filter((pt) => pt.asOfDate <= goal.startDate).at(-1)?.net ?? goal.startCents;
  }
  const current = points.at(-1)?.net ?? goal.startCents;
  const pace = netWorthPace(points, today);
  const projection = projectGoal({
    target: goal.targetCents,
    start: goal.startCents,
    current,
    deadline: goal.deadline,
    today,
    pace,
    saving: savingPace(cashFlow, today),
  });
  // Cuts are monthly, so with less than a month to go they can't close anything.
  const cuts = projection.shortBy && projection.monthsLeft >= 1 ? suggestCuts(await categoryAverages(userId, today), isNearDeadline(projection) ? projection.gap : projection.shortBy) : [];
  return {
    goal,
    projection,
    cuts,
    reachedOn: lastReached(points, goal.targetCents, goal.startDate) ?? (projection.status === "reached" ? today : null),
    next,
    nextYear: nextGoalYear(goal.deadline, today),
    suggestedNextCents: suggestTarget({ current, pace, months: 12 }),
    skipped: goal.deadline >= today && seen.includes(goalSkipKey(goal, today)),
  };
}

/** No goal yet: a target the current pace would reach by the default deadline. */
export async function suggestedGoal(userId: string): Promise<{ targetCents: number; deadline: string } | null> {
  const today = await todayFor(userId);
  const points = await netWorthTrend(userId, 200);
  const current = points.at(-1)?.net;
  if (current == null) return null;
  const deadline = defaultDeadline(today);
  const targetCents = suggestTarget({ current, pace: netWorthPace(points, today), months: monthsLeft(today, deadline) });
  return targetCents == null ? null : { targetCents, deadline };
}

/**
 * Sets the year's goal. With one in force, changes its target/deadline and
 * keeps where it started; otherwise starts one from today's net worth.
 */
export async function saveGoal(userId: string, input: { targetCents: number; deadline?: string }): Promise<GoalRow> {
  const today = await todayFor(userId);
  const { current: existing } = await goalsInForce(userId, today);
  if (existing) {
    const deadline = input.deadline ?? existing.deadline;
    await db.update(schema.goals).set({ targetCents: input.targetCents, deadline }).where(eq(schema.goals.id, existing.id));
    return { ...pick(existing), targetCents: input.targetCents, deadline };
  }
  const startCents = (await netWorthTrend(userId, 1)).at(-1)?.net ?? 0;
  const [row] = await db
    .insert(schema.goals)
    .values({ userId, targetCents: input.targetCents, startCents, startDate: today, deadline: input.deadline ?? defaultDeadline(today) })
    .returning(goalColumns);
  return row!;
}

/** Sets (or changes) next year's goal, leaving this year's as it is. Starts Jan 1, or today if that has gone by. */
export async function saveNextGoal(userId: string, targetCents: number): Promise<void> {
  const today = await todayFor(userId);
  const { current, next } = await goalsInForce(userId, today);
  if (next) {
    await db.update(schema.goals).set({ targetCents }).where(eq(schema.goals.id, next.id));
    return;
  }
  if (!current) {
    await saveGoal(userId, { targetCents });
    return;
  }
  const year = nextGoalYear(current.deadline, today);
  const jan1 = `${year}-01-01`;
  const startCents = (await netWorthTrend(userId, 1)).at(-1)?.net ?? 0;
  await db.insert(schema.goals).values({ userId, targetCents, startCents, startDate: jan1 > today ? jan1 : today, deadline: `${year}-12-31` });
}

/** Removes the goal in force (archived, so history stays), and any that ended before it. Next year's is kept. */
export async function archiveGoal(userId: string): Promise<void> {
  const { current } = await goalsInForce(userId, await todayFor(userId));
  if (!current) return;
  await db
    .update(schema.goals)
    .set({ archivedAt: new Date() })
    .where(and(eq(schema.goals.userId, userId), isNull(schema.goals.archivedAt), lte(schema.goals.deadline, current.deadline)));
}

/** "Not now" on the reached goal in force (web and mobile share it). */
export async function skipReachedGoal(userId: string): Promise<void> {
  const today = await todayFor(userId);
  const { current } = await goalsInForce(userId, today);
  if (current) await markAnnouncementSeen(userId, goalSkipKey(current, today));
}

/** Whether the one-time year-end goals announcement was dismissed (users.goals_intro_seen_at). */
export async function goalsIntroSeen(userId: string): Promise<boolean> {
  const [row] = await db.select({ seen: schema.users.goalsIntroSeenAt }).from(schema.users).where(eq(schema.users.id, userId)).limit(1);
  return row?.seen != null;
}

/** Records the dismissal: the announcement never shows again; Overview's "Set a goal" card stays until there is one. */
export async function markGoalsIntroSeen(userId: string): Promise<void> {
  await db.update(schema.users).set({ goalsIntroSeenAt: new Date() }).where(and(eq(schema.users.id, userId), isNull(schema.users.goalsIntroSeenAt)));
}
