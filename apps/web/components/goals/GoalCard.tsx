import Link from "next/link";
import { AlertTriangle, CheckCircle2, ChevronRight, Clock, Flag, Target } from "lucide-react";
import { formatCents } from "@tally/core/money";
import { isNearDeadline, type GoalStatus } from "@tally/core/goalMath";
import { Card } from "@/components/ui/Card";
import type { GoalSummary } from "@/lib/goals";
import { cn } from "@/lib/cn";
import { GOAL_STATUS_LABEL, daysLeftLabel, deadlineLabel } from "@/lib/goalCopy";
import { GoalReached } from "@/components/goals/GoalReached";

/** The verdict as icon + words + color (never color alone). */
const STATUS_LOOK: Record<GoalStatus, { tone: string; icon: typeof CheckCircle2 }> = {
  on_track: { tone: "text-positive bg-positive-subtle", icon: CheckCircle2 },
  off_track: { tone: "text-warning bg-warning-subtle", icon: AlertTriangle },
  reached: { tone: "text-positive bg-positive-subtle", icon: Flag },
  ended: { tone: "text-text-2 bg-sunken", icon: Clock },
  unknown: { tone: "text-text-2 bg-sunken", icon: Clock },
};

/**
 * A net worth figure inside running text: masked by "hide amounts". money-fit
 * (globals.css) swaps the figure for dots inline, so no gap the width of the
 * hidden number opens before the words that follow.
 */
function M({ cents }: { cents: number }) {
  return (
    <span className="money money-fit">
      <span>{formatCents(Math.round(cents))}</span>
    </span>
  );
}

/** goalLine (lib/goalCopy.ts) with each amount maskable. */
function GoalLineText({ summary: { projection: p, goal, reachedOn } }: { summary: GoalSummary }) {
  const by = deadlineLabel(goal.deadline);
  if (reachedOn && p.status !== "reached") return <>You passed it on {deadlineLabel(reachedOn)}. Now <M cents={p.gap} /> under.</>;
  if (p.status === "ended") return <>Ended <M cents={p.gap} /> short of the target.</>;
  if (isNearDeadline(p)) {
    const left = daysLeftLabel(p);
    return p.projected == null ? <>{left[0]!.toUpperCase() + left.slice(1)}.</> : <>Projected {by}: <M cents={p.projected} />, {left}.</>;
  }
  if (p.status === "unknown") return <>Needs <M cents={p.neededPerMonth ?? 0} /> a month to get there by {by}.</>;
  if (p.status === "on_track") return <>Projected {by}: <M cents={p.projected!} />.</>;
  return <>Projected {by}: <M cents={p.projected!} />. <M cents={p.shortBy!} /> more a month closes it.</>;
}

/**
 * The year-end goal on Overview (Tally Pop only): progress from where it
 * started to the target, the verdict, and the pace behind it. Empty: one
 * line and one action.
 */
/**
 * `showCurrent`: the Goals page, which has no net worth card of its own,
 * adds today's value to the sub line; Overview leaves it out, since the
 * net worth card right above already shows it.
 */
export function GoalCard({ summary, className, style, today, showCurrent = false }: { summary: GoalSummary | null; today: string; className?: string; style?: React.CSSProperties; showCurrent?: boolean }) {
  if (!summary) {
    return (
      <Card className={cn("p-5 flex flex-wrap items-center gap-4", className)} style={style}>
        <span className="w-10 h-10 flex-none rounded-control bg-brand-subtle text-brand flex items-center justify-center" aria-hidden="true">
          <Target size={20} strokeWidth={2} />
        </span>
        <span className="flex-1 min-w-[200px] flex flex-col">
          <span className="font-bold text-[16px] text-text">Set a goal for the year</span>
          <span className="text-[13.5px] text-text-2">Pick a net worth to reach by Dec 31 and Tally tracks the pace.</span>
        </span>
        <Link href="/goals" className="ui-btn ui-btn-primary inline-flex items-center h-9 px-4 rounded-control bg-brand text-on-brand font-medium text-[15px] hover:bg-brand-hover">
          Set a goal
        </Link>
      </Card>
    );
  }
  const { projection: p, goal } = summary;
  if (p.status === "reached") {
    return (
      <Card className={cn("p-5 lg:p-6", className)} style={style}>
        <GoalReached summary={summary} today={today} />
      </Card>
    );
  }
  const status = STATUS_LOOK[p.status];
  const projectedPct = p.projected != null && goal.targetCents > goal.startCents ? Math.min(1, Math.max(0, (p.projected - goal.startCents) / (goal.targetCents - goal.startCents))) : null;
  return (
    <Link href="/goals" className={cn("block", className)} style={style}>
      <Card className="p-5 lg:p-6 flex flex-col gap-3 hover:border-border-strong transition-colors">
        <span className="text-xs font-semibold uppercase tracking-[0.08em] text-text-2">Year-end goal</span>
        {/* One size per line, so the masked dots read evenly too. */}
        {/* Leads with what's left, not net worth again (Overview's card above has it). One size per line. */}
        <span className="font-display text-[32px] leading-none text-text tabular">
          <M cents={p.gap} />
        </span>
        <span className="text-[13.5px] text-text-2 tabular">
          {p.status === "ended" ? "short of" : "left to reach"} <M cents={p.target} /> by {deadlineLabel(goal.deadline)}
          {showCurrent && <> · now <M cents={p.current} /></>}
        </span>
        <div className="ui-meter relative h-3 rounded-full bg-sunken overflow-hidden" role="img" aria-label={`${Math.round(p.progress * 100)}% of the way from where it started`}>
          <div className="h-full rounded-full bg-brand" style={{ width: `${p.progress * 100}%` }} />
          {projectedPct != null && <div className="absolute top-0 bottom-0 w-0 border-l-2 border-dashed border-text" style={{ left: `${projectedPct * 100}%` }} title="Where the pace lands by the deadline" />}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13.5px] font-semibold", status.tone)}>
            <status.icon size={14} strokeWidth={2} aria-hidden="true" /> {GOAL_STATUS_LABEL[p.status]}
          </span>
          <span className="text-[13.5px] text-text tabular"><GoalLineText summary={summary} /></span>
        </div>
        {p.pace != null && (
          <span className="text-[13.5px] text-text-2 tabular border-t border-border pt-3">
            Pace <M cents={p.pace} />/mo
            {p.saving != null && (
              <>
                : saving <M cents={p.saving} />, markets and debt <M cents={p.pace - p.saving} />
              </>
            )}
          </span>
        )}
      </Card>
    </Link>
  );
}

/**
 * Budgets' one line about the goal (Tally Pop, current month): spending is
 * where an off-track goal is won back, so the verdict sits beside it.
 */
export function GoalBudgetLine({ summary, className }: { summary: GoalSummary | null; className?: string }) {
  if (!summary) return null;
  const { projection: p } = summary;
  const status = STATUS_LOOK[p.status];
  // One line: the verdict, then the one number that matters next to a budget.
  const detail =
    p.status === "reached" ? (
      p.current > p.target ? <><M cents={p.current - p.target} /> past</> : null
    ) : isNearDeadline(p) ? (
      <><M cents={p.gap} /> to go, {daysLeftLabel(p)}</>
    ) : p.status === "off_track" ? (
      <>spend <M cents={p.shortBy!} /> less a month</>
    ) : p.status === "on_track" ? (
      <><M cents={p.gap} /> to go</>
    ) : null;
  return (
    <Link href="/goals" className={cn("flex items-center gap-2.5 w-fit max-w-full rounded-control border border-border bg-surface px-3.5 py-2 text-[13.5px] text-text-2 hover:bg-surface-2", className)}>
      <status.icon size={16} strokeWidth={2} className={cn("flex-none", status.tone.split(" ")[0])} aria-hidden="true" />
      <span className="tabular truncate">
        <span className="font-semibold text-text">Year-end goal</span> · <span className={cn("font-semibold", status.tone.split(" ")[0])}>{GOAL_STATUS_LABEL[p.status]}</span>
        {detail && <> · {detail}</>}
      </span>
      <ChevronRight size={16} strokeWidth={2} className="flex-none text-text-3" aria-hidden="true" />
    </Link>
  );
}
