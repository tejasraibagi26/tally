import Link from "next/link";
import { GoalReachedActions } from "@/components/goals/GoalReachedActions";
import { formatCents } from "@tally/core/money";
import { leadsWithNextGoal, reachedMark } from "@tally/core/goalMath";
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
 * much and when, how far net worth came, and what to do next. `hero`
 * sits on the goal view's grape card and takes its colours.
 */
export function GoalReached({ summary, today, hero = false }: { summary: GoalSummary; today: string; hero?: boolean }) {
  const { goal, projection: p, reachedOn, next, nextYear } = summary;
  const mark = reachedMark(goal.startCents, p.target, p.current) * 100;
  const open = goal.deadline >= today;
  const nextFirst = leadsWithNextGoal(goal.deadline, today) || !open;
  const setNext = nextYear != null && !next && { href: "/goals#next", label: `Set your ${nextYear} goal` };
  const raise = open && { href: "/goals#target", label: "Raise this year's target" };
  // One at a time; Goals has both.
  const action = nextFirst ? setNext || raise : raise || setNext;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <DrawnTally seenKey={`${goal.id}:${p.target}`} />
        <div className="flex flex-col gap-1 min-w-0">
          {/* With amounts hidden, words instead of a sentence full of dots. */}
          <span className="when-amounts-hidden font-display text-[28px] leading-tight text-text">Goal reached</span>
          <span className="when-amounts-shown flex flex-col sm:block font-display text-[28px] leading-tight text-text tabular">
            <span className="max-sm:font-ui max-sm:text-[13.5px] max-sm:text-text-2">You passed</span> <M cents={p.target} />
          </span>
          <span className="when-amounts-shown text-[13.5px] text-text-2 tabular">
            {p.current > p.target ? <><M cents={p.current - p.target} /> past your goal</> : <>Right on your goal</>}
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
        <div className="mt-2 flex flex-wrap justify-between gap-x-6 gap-y-1 text-[12px] text-text-2 tabular">
          <span>
            Up <M cents={p.current - goal.startCents} /> since {deadlineLabel(goal.startDate)}
          </span>
          {reachedOn && <span>Reached {deadlineLabel(reachedOn)}</span>}
          <span>
            Now <span className="font-medium text-text"><M cents={p.current} /></span>
          </span>
        </div>
      </div>

      {next && (
        <p className="m-0 text-[13.5px] text-text-2 tabular">
          Your {next.deadline.slice(0, 4)} goal: <span className="font-medium text-text"><M cents={next.targetCents} /></span>, from {deadlineLabel(next.startDate)}.{" "}
          <Link href="/goals#next" className="font-medium text-text underline underline-offset-2">Change</Link>
        </p>
      )}
      {action && !summary.skipped && (
        <GoalReachedActions action={action} canSkip={open} hero={hero} />
      )}
    </div>
  );
}
