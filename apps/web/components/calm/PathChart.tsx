import { pathShape } from "@tally/core/goalPath";
import type { GoalPath } from "@/lib/goalPath";
import { Private, monthYear, utc } from "./ui";

const short = (date: string) => utc(date, { month: "short", year: "numeric" });

/**
 * The road so far and the road at today's pace, to the goal. The lines
 * stretch with the page; dots and labels sit over them as HTML, so they
 * never stretch and the text stays text.
 */
export function PathChart({ path }: { path: GoalPath }) {
  const { aim, today, points } = path;
  if (!aim) return null;
  const { goal, p, arrives } = aim;
  const s = pathShape({ today, points, current: p.current, target: goal.targetCents, deadline: goal.deadline, arrives });
  if (!s) return null;
  const at = (v: number) => (v * 100).toFixed(2);
  const line = s.past.map((pt, i) => `${i ? "L" : "M"}${at(pt.x)} ${at(pt.y)}`).join("");

  return (
    <div
      className="cm-path"
      role="img"
      aria-label={arrives ? `Your net worth over the past year, and the path ahead: your goal in ${monthYear(arrives)}, with a target date of ${monthYear(goal.deadline)}.` : "Your net worth over the past year, below your goal."}
    >
      <span className="lab" aria-hidden="true">Goal <Private cents={goal.targetCents} /></span>
      <div className="cm-plot" aria-hidden="true">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d={`${line}V100H0Z`} className="wash" />
          <line x1="0" x2="100" y1={at(s.goalY)} y2={at(s.goalY)} />
          <path d={line} className="past" />
          {s.arriveX != null && <path d={`M${at(s.today.x)} ${at(s.today.y)}L${at(s.arriveX)} ${at(s.goalY)}`} className="ahead" />}
        </svg>
        <span className="now" style={{ left: `${at(s.today.x)}%`, top: `${at(s.today.y)}%` }} />
      </div>
      <div className="cm-axis" aria-hidden="true">
        <span>{short(s.from)}</span>
        {s.today.x > 0.25 && s.today.x < 0.75 && <span className="at" style={{ left: `${at(s.today.x)}%` }}>Today</span>}
        <span>{short(s.end)}</span>
      </div>
    </div>
  );
}
