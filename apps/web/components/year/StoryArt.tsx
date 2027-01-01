import type { CSSProperties } from "react";
import { formatPercent } from "@tally/core/money";
import { tallyGroups } from "@tally/core/popView";
import type { YearReview } from "@tally/core/yearReview";
import type { StoryKey } from "@tally/core/yearStory";
import { TALLY_STROKES } from "@/components/Logo";

const MONTHS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const at = (n: number) => ({ "--n": n }) as CSSProperties;

/** Each screen's picture, drawn from the year's own numbers and run to the stage's edges. */
export function StoryArt({ slide, review: r }: { slide: StoryKey; review: YearReview }) {
  switch (slide) {
    case "cover":
      return (
        <svg className="ys-art ys-mark" viewBox="3.4 4 17 16" fill="none" aria-hidden="true">
          {TALLY_STROKES.map((l, i) => (
            <line key={i} {...l} pathLength={1} style={at(i)} stroke={i === 4 ? "var(--ys-accent)" : "currentColor"} strokeWidth={1.9} strokeLinecap="round" />
          ))}
        </svg>
      );
    case "months":
      return <Months r={r} />;
    case "categories":
      return <Bands r={r} />;
    case "visits":
      return <Visits count={r.mostVisited?.count ?? 0} />;
    case "kept":
      return <Kept r={r} />;
    case "networth":
      return <Line values={r.netWorthLine} />;
    case "goal":
      return <Goal r={r} />;
    default:
      return null;
  }
}

function Months({ r }: { r: YearReview }) {
  const max = Math.max(1, ...r.months.map((m) => m.spend));
  return (
    <div className="ys-art ys-months" aria-hidden="true">
      {MONTHS.map((letter, i) => {
        const m = r.months.find((x) => Number(x.month.slice(5, 7)) === i + 1);
        return (
          <span key={i} data-top={m != null && m.month === r.biggestMonth?.month ? "" : undefined}>
            <i style={{ ...at(i), height: `${((m?.spend ?? 0) / max) * 100}%` }} />
            <b>{letter}</b>
          </span>
        );
      })}
    </div>
  );
}

/** The top five and everything else, each as tall as its share. */
function Bands({ r }: { r: YearReview }) {
  const rest = 1 - r.topCategories.reduce((s, c) => s + c.share, 0);
  const rows = [...r.topCategories.map((c) => ({ label: c.label, share: c.share })), ...(rest > 0.005 ? [{ label: "Everything else", share: rest }] : [])];
  return (
    <div className="ys-art ys-bands" aria-hidden="true">
      {rows.map((c, i) => (
        <span key={c.label} style={{ ...at(i), flexGrow: c.share }}>
          <b>{c.label}</b>
          <b>{formatPercent(c.share)}</b>
        </span>
      ))}
    </div>
  );
}

/** One stroke a payment, in fives. Past MAX the number in the note carries on alone. */
function Visits({ count }: { count: number }) {
  const MAX = 300;
  const { full, rest } = tallyGroups(Math.min(count, MAX));
  const groups = [...Array.from({ length: full }, () => 5), ...(rest ? [rest] : [])];
  // Fewest columns that still fit the stage's lower part (about 100 wide by 88 tall; a group is 1.15 as tall as it is wide).
  let cols = 3;
  while (Math.ceil(groups.length / cols) * (100 / cols) * 1.05 > 88) cols++;
  return (
    <div className="ys-art ys-visits" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }} aria-hidden="true">
      {groups.map((n, g) => (
        <svg key={g} viewBox="3.4 4 17 16" fill="none" style={{ "--n": g, "--of": groups.length } as CSSProperties}>
          {TALLY_STROKES.slice(0, n).map((l, i) => (
            <line key={i} {...l} stroke={i === 4 ? "var(--ys-accent)" : "currentColor"} strokeWidth={1.9} strokeLinecap="round" />
          ))}
        </svg>
      ))}
    </div>
  );
}

/** What came in, split into what went out and what stayed; or what went out past it. */
function Kept({ r }: { r: YearReview }) {
  const over = r.saved < 0;
  const part = over ? -r.saved / Math.max(1, r.spend) : r.saved / Math.max(1, r.income);
  return (
    <div className="ys-art ys-kept" aria-hidden="true">
      <span style={{ flexGrow: 1 - part }}><b>{over ? "Came in" : "Spent"}</b></span>
      <span data-top="" style={{ flexGrow: part }}><b>{over ? "Over" : "Kept"}</b></span>
    </div>
  );
}

function Line({ values }: { values: number[] }) {
  if (values.length < 3) return null;
  const [min, max] = [Math.min(...values), Math.max(...values)];
  const pts = values.map((v, i) => [(i / (values.length - 1)) * 100, 84 - ((v - min) / Math.max(1, max - min)) * 72] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join("");
  return (
    <svg className="ys-art ys-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path d={`${line}L100 100L0 100Z`} fill="var(--ys-accent)" />
    </svg>
  );
}

/** Filled to where the year got, with the goal as a line across. */
function Goal({ r }: { r: YearReview }) {
  const g = r.goal;
  if (!g) return null;
  const reached = g.net >= g.target;
  // A little past the line once reached, so the line still shows.
  const fill = reached ? 92 : Math.max(3, g.progress * 80);
  return (
    <div className="ys-art ys-goal" data-reached={reached || undefined} aria-hidden="true">
      <i style={{ height: `${fill}%` }} />
      <span><b>Goal</b></span>
    </div>
  );
}
