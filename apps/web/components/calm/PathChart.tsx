import { pathShape } from "@tally/core/goalPath";
import type { GoalPath } from "@/lib/goalPath";
import { monthYear, shortMonth, utc } from "./ui";

const compact = (cents: number) => {
  const d = cents / 100;
  return Math.abs(d) >= 1_000_000 ? `$${+(d / 1_000_000).toFixed(2)}M` : `$${Math.round(d / 1000)}k`;
};

/**
 * The road so far and the road at today's pace, to the goal. The lines
 * stretch with the page; dots and labels sit over them as HTML, so they
 * never stretch and the text stays text.
 */
export function PathChart({ path }: { path: GoalPath }) {
  const { aim, today, points } = path;
  if (!aim) return null;
  const { goal, p, arrives } = aim;
  const top = goal.targetCents;
  const s = pathShape({ today, points, current: p.current, target: top, deadline: goal.deadline, arrives });
  if (!s) return null;
  const X = (x: number) => x * 100;
  const Y = X;
  const line = s.past.map((pt, i) => `${i ? "L" : "M"}${X(pt.x).toFixed(2)} ${Y(pt.y).toFixed(2)}`).join("");

  return (
    <div
      className="cm-path"
      role="img"
      aria-label={arrives ? `Your net worth over the past year, and the path ahead: your goal in ${monthYear(arrives)}, with a target date of ${monthYear(goal.deadline)}.` : "Your net worth over the past year, below your goal."}
    >
      <div className="cm-plot" aria-hidden="true">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <line x1="0" x2="100" y1={Y(s.goalY)} y2={Y(s.goalY)} className="goal" />
          {s.dueX != null && <line x1={X(s.dueX)} x2={X(s.dueX)} y1="0" y2="100" className="due" />}
          <path d={line} className="past" />
          {s.arriveX != null && <path d={`M${X(s.today.x)} ${Y(s.today.y)}L${X(s.arriveX)} ${Y(s.goalY)}`} className="ahead" />}
        </svg>
        <span className="lab top">Goal <span className="money money-fit"><span>{compact(top)}</span></span></span>
        {s.dueX != null && <span className="lab due" style={{ right: `${100 - X(s.dueX)}%` }}>by {utc(goal.deadline, { month: "short", year: "numeric" })}</span>}
        {s.stops.map((v) => (
          <span key={v.value} className={X(v.x) > 82 ? "stop left" : "stop"} style={{ left: `${X(v.x)}%`, top: `${Y(v.y)}%` }}>
            <span className="money money-fit"><span>{compact(v.value)}</span></span>
          </span>
        ))}
        <span className="now" style={{ left: `${X(s.today.x)}%`, top: `${Y(s.today.y)}%` }} />
        {s.arriveX != null && s.arriveX < 1 && <span className="land" style={{ left: `${X(s.arriveX)}%`, top: `${Y(s.goalY)}%` }} />}
      </div>
      <div className="cm-axis" aria-hidden="true">
        <span>{shortMonth(s.from)} {s.from.slice(0, 4)}</span>
        {s.today.x > 0.18 && s.today.x < 0.78 && <span className="at" style={{ left: `${X(s.today.x)}%` }}>Today</span>}
        <span>{utc(s.end, { month: "short", year: "numeric" })}</span>
      </div>
    </div>
  );
}
