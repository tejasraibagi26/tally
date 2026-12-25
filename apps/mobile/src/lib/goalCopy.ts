import { AlertTriangle, CheckCircle2, Clock, Flag, type LucideIcon } from "lucide-react-native";
import { formatCents } from "@tally/core/money";
import { daysToSpare, goalDaysLeft, isNearDeadline, type GoalProjection, type GoalStatus } from "@tally/core/goalMath";
import type { GoalSummary } from "@/lib/queries/goals";
import { usePrivacy } from "@/lib/PrivacyContext";

// Mobile's copy of apps/web/lib/goalCopy.ts: the same words, so web, mobile
// and email say the same thing.
export const GOAL_STATUS: Record<GoalStatus, { label: string; tone: "positive" | "warning" | "text-2"; icon: LucideIcon }> = {
  on_track: { label: "On track", tone: "positive", icon: CheckCircle2 },
  off_track: { label: "Off track", tone: "warning", icon: AlertTriangle },
  reached: { label: "Reached", tone: "positive", icon: Flag },
  ended: { label: "Deadline passed", tone: "text-2", icon: Clock },
  unknown: { label: "Needs a month of history", tone: "text-2", icon: Clock },
};

export function deadlineLabel(deadline: string): string {
  return new Date(`${deadline}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

/** "7 days left", counting today. */
export function daysLeftLabel(p: Pick<GoalProjection, "monthsLeft">): string {
  const n = goalDaysLeft(p);
  return n === 1 ? "last day" : `${n} days left`;
}

/** Net worth figures follow "hide amounts" (goal amounts are net worth); spending never does. */
export type Fmt = (cents: number) => string;
export function usePrivateMoney(): Fmt {
  const { hidden } = usePrivacy();
  return (c) => (hidden ? "••••••" : formatCents(c));
}

/** Reached once, under the target again now: what happened, or null. */
export function dippedLine(s: GoalSummary, money: Fmt = formatCents): string | null {
  const p = s.projection!;
  return s.reachedOn && p.status !== "reached" ? `You passed it on ${deadlineLabel(s.reachedOn)}. Now ${money(p.gap)} under.` : null;
}

export function goalLine(s: GoalSummary, money: Fmt = formatCents): string {
  const p = s.projection!;
  const by = deadlineLabel(s.goal!.deadline);
  const dipped = dippedLine(s, money);
  if (dipped) return dipped;
  if (p.status === "reached") {
    return `You passed ${money(p.target)}${p.current > p.target ? `, ${money(p.current - p.target)} past your goal` : ""}${daysToSpare(s.reachedOn, s.goal!.deadline)}.`;
  }
  if (p.status === "ended") return `Ended ${money(p.gap)} short of the target.`;
  if (isNearDeadline(p)) {
    const left = daysLeftLabel(p);
    return p.projected == null ? `${left[0]!.toUpperCase()}${left.slice(1)}.` : `Projected ${by}: ${money(Math.round(p.projected))}, ${left}.`;
  }
  if (p.status === "unknown") return `Needs ${money(Math.round(p.neededPerMonth ?? 0))} a month to get there by ${by}.`;
  if (p.status === "on_track") return `Projected ${by}: ${money(Math.round(p.projected!))}.`;
  return `Projected ${by}: ${money(Math.round(p.projected!))}. ${money(Math.round(p.shortBy!))} more a month closes it.`;
}
