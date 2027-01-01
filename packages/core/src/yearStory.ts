import { formatCents, formatPercent } from "./money";
import type { YearReview } from "./yearReview";

/**
 * Year in review as a story: one fact a screen, played full screen the first
 * time the review is opened, and again from its "Play" button (web
 * components/year/YearStory, mobile components/year/YearStory). The words and
 * the order live here so both tell the same story; each app draws its own.
 */

export type StoryKey = "cover" | "months" | "categories" | "visits" | "kept" | "networth" | "goal" | "end";
/** The screen's ground. Text and drawing colours follow from it. */
export type StoryGround = "grape" | "marigold" | "ink" | "cream";

/** Words, or an amount. `private` ones follow "hide amounts". */
export type StoryPart = string | { cents: number; private?: boolean; signed?: boolean };

export interface StorySlide {
  key: StoryKey;
  ground: StoryGround;
  /** Small line above. */
  lead: StoryPart[];
  /** The screen's answer. */
  big: StoryPart[];
  /** One or two sentences under it. */
  note: StoryPart[];
}

/** What users.seen_announcements remembers a played story under. */
export function yearStoryKey(year: number): `year-story:${number}` {
  return `year-story:${year}`;
}

function shortDay(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).replace(" ", "\u00a0");
}

/** A screen per fact the year has; ones without data are left out. Empty when there's nothing to tell. */
export function yearStory(r: YearReview): StorySlide[] {
  const active = r.months.filter((m) => m.spend > 0 || m.income > 0);
  if (active.length === 0 || r.inProgress) return [];
  const slides: StorySlide[] = [];
  const add = (key: StoryKey, ground: StoryGround, lead: StoryPart[], big: StoryPart[], note: StoryPart[]) => slides.push({ key, ground, lead, big, note });

  const count = `${r.transactionCount.toLocaleString("en-US")} transactions`;
  add("cover", "grape", ["Year in review"], [`Your ${r.year}, tallied.`], [active.length === 12 ? `${count} over 12 months.` : `${count} since ${active[0]!.label}.`]);

  if (r.biggestMonth && r.calmestMonth) {
    add(
      "months",
      "cream",
      ["Your biggest month was"],
      [r.biggestMonth.label],
      [{ cents: r.biggestMonth.spend }, ` spent. ${r.calmestMonth.label} was the calmest, at `, { cents: r.calmestMonth.spend }, "."],
    );
  }

  const top = r.topCategories[0];
  if (top) add("categories", "ink", ["The most went to"], [top.label], [{ cents: top.total }, `, ${formatPercent(top.share)} of what you spent.`]);

  if (r.mostVisited) {
    add("visits", "marigold", ["The place you paid most often"], [r.mostVisited.label], [`${r.mostVisited.count} times, for `, { cents: r.mostVisited.total }, " in all."]);
  }

  if (r.income > 0) {
    if (r.saved >= 0) add("kept", "grape", ["You kept"], [{ cents: r.saved, private: true }], ["of the ", { cents: r.income, private: true }, ` that came in. That\u2019s ${formatPercent(r.savingsRate ?? 0)}.`]);
    else add("kept", "grape", ["You spent"], [{ cents: -r.saved, private: true }], ["more than the ", { cents: r.income, private: true }, " that came in."]);
  }

  if (r.netWorth) {
    const up = r.netWorth.change >= 0;
    add(
      "networth",
      "cream",
      [`Your net worth went ${up ? "up" : "down"}`],
      [{ cents: Math.abs(r.netWorth.change), private: true }],
      ["From ", { cents: r.netWorth.start, private: true }, ` ${r.netWorth.fromJan1 ? "on Jan\u00a01" : `on ${shortDay(r.netWorth.startDate)}, when tracking began,`} to `, { cents: r.netWorth.now, private: true }, "."],
    );
  }

  if (r.goal) {
    const { target, net, progress, reachedOn } = r.goal;
    if (net >= target) add("goal", "marigold", ["You reached your goal"], [{ cents: target, private: true }], [reachedOn ? `Passed on ${shortDay(reachedOn)}.` : "Reached by the end of the year."]);
    else if (reachedOn) add("goal", "marigold", ["You passed your goal"], [{ cents: target, private: true }], [`on ${shortDay(reachedOn)}, and ended the year `, { cents: target - net, private: true }, " under."]);
    else add("goal", "marigold", ["You got"], [`${Math.floor(progress * 100)}%`], ["of the way to ", { cents: target, private: true }, ". ", { cents: target - net, private: true }, " to go."]);
  }

  add("end", "ink", [], [`That\u2019s ${r.year}.`], []);
  return slides;
}

/** The closing screen's few lines, in order. */
export function yearStoryRecap(r: YearReview): { label: string; value: StoryPart }[] {
  const out: { label: string; value: StoryPart }[] = [];
  if (r.income > 0) out.push({ label: r.saved >= 0 ? "Kept" : "Overspent", value: { cents: Math.abs(r.saved), private: true } });
  if (r.netWorth) out.push({ label: "Net worth", value: { cents: r.netWorth.change, private: true, signed: true } });
  if (r.topCategories[0]) out.push({ label: "Most went to", value: r.topCategories[0].label });
  if (r.biggestMonth) out.push({ label: "Biggest month", value: r.biggestMonth.label });
  return out;
}

/** A part as plain text, for screen readers and alt text. */
export function storyText(parts: StoryPart[], hidden = false): string {
  return parts.map((p) => (typeof p === "string" ? p : p.private && hidden ? "hidden" : formatCents(p.cents, { signed: p.signed }))).join("");
}
