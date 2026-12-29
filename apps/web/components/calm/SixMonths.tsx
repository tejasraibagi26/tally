"use client";

import { useState } from "react";
import type { PathMonth } from "@/lib/goalPath";
import { Private, monthName, shortMonth } from "./ui";

/** Saved and everything else, stacked by month against what the goal needs. Pick a month for its amounts. */
export function SixMonths({ months, need }: { months: PathMonth[]; need: number | null }) {
  const [on, setOn] = useState(months.length - 1);
  const m = months[on]!;
  const ups = (x: PathMonth) => Math.max(0, x.saved) + Math.max(0, x.other ?? 0);
  const downs = (x: PathMonth) => Math.min(0, x.saved) + Math.min(0, x.other ?? 0);
  const top = Math.max(need ?? 0, ...months.map(ups), 1) * 1.08;
  const bottom = Math.min(0, ...months.map(downs));
  const pct = (v: number) => `${(Math.abs(v) / (top - bottom)) * 100}%`;
  const zero = `${(-bottom / (top - bottom)) * 100}%`;

  return (
    <>
      <div className="cm-months" role="group" aria-label="Pick a month to see its amounts">
        {need != null && <span className="need" style={{ bottom: `calc(26px + (100% - 26px) * ${(need - bottom) / (top - bottom)})` }} aria-hidden="true" />}
        {months.map((x, i) => (
          <button key={x.month} type="button" aria-pressed={i === on} aria-label={monthName(x.month)} onClick={() => setOn(i)}>
            <span className="bars" aria-hidden="true">
              <i className="up" style={{ bottom: zero, height: pct(ups(x)) }}>
                <i className="mk" style={{ flexGrow: Math.max(0, x.other ?? 0) }} />
                <i className="sv" style={{ flexGrow: Math.max(0, x.saved) }} />
              </i>
              {downs(x) < 0 && (
                <i className="down" style={{ top: `calc(100% - ${zero})`, height: pct(downs(x)) }}>
                  <i className="sv" style={{ flexGrow: -Math.min(0, x.saved) }} />
                  <i className="mk" style={{ flexGrow: -Math.min(0, x.other ?? 0) }} />
                </i>
              )}
            </span>
            {shortMonth(x.month)}
          </button>
        ))}
      </div>
      <dl className="cm-facts" aria-live="polite">
        <div className="head">
          <dt>{monthName(m.month)}{on === months.length - 1 ? " so far" : ""}</dt>
          <dd>{m.other != null && <Private cents={m.saved + m.other} signed />}</dd>
        </div>
        <div>
          <dt><i className="sq sv" />You saved</dt>
          <dd><Private cents={m.saved} signed /></dd>
        </div>
        <div>
          <dt><i className="sq mk" />Markets and debt</dt>
          <dd>{m.other != null ? <Private cents={m.other} signed /> : "Not tracked yet"}</dd>
        </div>
        {need != null && (
          <div>
            <dt><i className="dash" />Needed each month</dt>
            <dd><Private cents={need} /></dd>
          </div>
        )}
      </dl>
    </>
  );
}
