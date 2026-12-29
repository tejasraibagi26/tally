import { checkpoints } from "@tally/core/goalPath";
import type { GoalPath } from "@/lib/goalPath";
import { monthYear, shortMonth, utc } from "./ui";

const DAY = 86_400_000;
const t = (d: string) => Date.parse(`${d}T00:00:00Z`);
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
  if (!aim || points.length < 2) return null;
  const { goal, p, arrives } = aim;
  const from = points.find((pt) => pt.asOfDate >= utcYearAgo(today))!;
  const past = points.filter((pt) => pt.asOfDate >= from.asOfDate);
  const now = p.current;
  const end = Math.max(t(goal.deadline), arrives ? t(arrives) : 0);
  // A goal decades out would squash the past to nothing; the road ahead then runs off the edge.
  const span = Math.min(end - t(today), 8 * (t(today) - t(from.asOfDate)));
  const t0 = t(from.asOfDate);
  const t1 = t(today) + span * 1.06 + DAY;
  const lows = Math.min(...past.map((pt) => pt.net), now);
  const top = goal.targetCents;
  const lo = lows - (top - lows) * 0.08;
  const X = (ms: number) => ((ms - t0) / (t1 - t0)) * 100;
  const Y = (v: number) => 100 - ((v - lo) / (top - lo)) * 100;
  const line = past.map((pt, i) => `${i ? "L" : "M"}${X(t(pt.asOfDate)).toFixed(2)} ${Y(pt.net).toFixed(2)}`).join("") + `L${X(t(today)).toFixed(2)} ${Y(now).toFixed(2)}`;
  const at = (v: number) => t(today) + ((v - now) / (top - now)) * (t(arrives!) - t(today));
  const stops = arrives ? checkpoints(now, top).filter((v) => at(v) < t1) : [];
  const due = t(goal.deadline);

  return (
    <div
      className="cm-path"
      role="img"
      aria-label={arrives ? `Your net worth over the past year, and the path ahead: your goal in ${monthYear(arrives)}, with a target date of ${monthYear(goal.deadline)}.` : "Your net worth over the past year, below your goal."}
    >
      <div className="cm-plot" aria-hidden="true">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <line x1="0" x2="100" y1={Y(top)} y2={Y(top)} className="goal" />
          {due < t1 && <line x1={X(due)} x2={X(due)} y1="0" y2="100" className="due" />}
          <path d={line} className="past" />
          {arrives && <path d={`M${X(t(today))} ${Y(now)}L${X(t(arrives))} ${Y(top)}`} className="ahead" />}
        </svg>
        <span className="lab top">Goal <span className="money money-fit"><span>{compact(top)}</span></span></span>
        {due < t1 && <span className="lab due" style={{ right: `${100 - X(due)}%` }}>by {utc(goal.deadline, { month: "short", year: "numeric" })}</span>}
        {stops.map((v) => (
          <span key={v} className={X(at(v)) > 82 ? "stop left" : "stop"} style={{ left: `${X(at(v))}%`, top: `${Y(v)}%` }}>
            <span className="money money-fit"><span>{compact(v)}</span></span>
          </span>
        ))}
        <span className="now" style={{ left: `${X(t(today))}%`, top: `${Y(now)}%` }} />
        {arrives && t(arrives) < t1 && <span className="land" style={{ left: `${X(t(arrives))}%`, top: `${Y(top)}%` }} />}
      </div>
      <div className="cm-axis" aria-hidden="true">
        <span>{shortMonth(from.asOfDate)} {from.asOfDate.slice(0, 4)}</span>
        {X(t(today)) > 18 && X(t(today)) < 78 && <span className="at" style={{ left: `${X(t(today))}%` }}>Today</span>}
        <span>{utc(new Date(Math.min(end, t1)).toISOString().slice(0, 10), { month: "short", year: "numeric" })}</span>
      </div>
    </div>
  );
}

function utcYearAgo(today: string): string {
  return new Date(t(today) - 365 * DAY).toISOString().slice(0, 10);
}
