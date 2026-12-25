import Link from "next/link";
import { formatCents } from "@tally/core/money";
import { daysToSpare, leadsWithNextGoal, reachedMark } from "@tally/core/goalMath";
import { DrawnTally } from "@/components/goals/DrawnTally";
import type { GoalSummary } from "@/lib/goals";
import { deadlineLabel } from "@/lib/goalCopy";
import { cn } from "@/lib/cn";

/** A net worth figure inside running text: masked by "hide amounts". */
function M({ cents }: { cents: number }) {
  return (
    <span className="money money-fit">
      <span>{formatCents(Math.round(cents))}</span>
    </span>
  );
}

/**
 * A reached year-end goal, on Overview and Goals: what was passed, by how
 * much and how early, how far net worth came, and what to do next. `hero`
 * sits on the goal view's grape card and takes its colours.
 */
export function GoalReached({ summary, today, hero = false }: { summary: GoalSummary; today: string; hero?: boolean }) {
  const { goal, projection: p, reachedOn, next, nextYear } = summary;
  const mark = reachedMark(goal.startCents, p.target, p.current) * 100;
  const open = goal.deadline >= today;
  const nextFirst = leadsWithNextGoal(goal.deadline, today) || !open;
  const primary = cn(
    "ui-btn inline-flex items-center h-9 px-4 rounded-control text-[15px] font-medium",
    hero ? "bg-text text-[var(--hero-bg)]" : "ui-btn-primary bg-brand text-on-brand hover:bg-brand-hover",
  );
  const secondary = cn("inline-flex items-center h-9 px-1 text-[15px] font-medium underline underline-offset-2", hero ? "text-text" : "text-brand");
  const setNext = nextYear != null && !next && { href: "/goals#next", label: `Set your ${nextYear} goal` };
  const raise = open && { href: "/goals#target", label: "Raise this year's target" };
  const actions = (nextFirst ? [setNext, raise] : [raise, setNext]).filter((a) => a !== false);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <DrawnTally seenKey={`${goal.id}:${p.target}`} />
        <div className="flex flex-col gap-1 min-w-0">
          <span className="font-display text-[28px] leading-tight text-text tabular">
            You passed <M cents={p.target} />
          </span>
          <span className="text-[14px] text-text-2 tabular">
            {p.current > p.target ? <><M cents={p.current - p.target} /> past your goal</> : <>Right on your goal</>}
            {daysToSpare(reachedOn, goal.deadline)}.
          </span>
        </div>
      </div>

      <div>
        <div
          className={cn("relative h-3 rounded-full", hero ? "bg-[var(--marigold)]" : "bg-brand")}
          role="img"
          aria-label={`Past the target, which sits ${Math.round(mark)} percent along the bar`}
        >
          <span
            className={cn("absolute -top-1 -bottom-1 w-[3px] -ml-[1.5px] rounded-full", hero ? "bg-text" : "bg-text ring-2 ring-[var(--surface)]")}
            style={{ left: `${mark}%` }}
          />
        </div>
        <div className="mt-2 flex flex-wrap justify-between gap-x-6 gap-y-1 text-[12.5px] text-text-2 tabular">
          <span>
            Up <M cents={p.current - goal.startCents} /> since {deadlineLabel(goal.startDate)}
          </span>
          <span>
            Now <span className="font-medium text-text"><M cents={p.current} /></span>
          </span>
        </div>
      </div>

      {next && (
        <p className="m-0 text-[14px] text-text-2 tabular">
          Your {next.deadline.slice(0, 4)} goal: <span className="font-medium text-text"><M cents={next.targetCents} /></span>, from {deadlineLabel(next.startDate)}.{" "}
          <Link href="/goals#next" className="font-medium text-text underline underline-offset-2">Change</Link>
        </p>
      )}
      {actions.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {actions.map((a, i) => (
            <Link key={a.href} href={a.href} className={i === 0 ? primary : secondary}>
              {a.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
