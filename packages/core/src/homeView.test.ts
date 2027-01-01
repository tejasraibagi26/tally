import { describe, expect, it } from "vitest";
import { projectGoal } from "./goalMath";
import { arrivalDate } from "./goalPath";
import type { CategoryMonths } from "./spendingRoom";
import { budgetsToShow, dayWord, monthFacts, monthsSaved, paceAnswer, paceBasis, stopsOnTheWay, waysToBeOnTime } from "./homeView";

const money = (c: number) => `$${c / 100}`;
const at = (pace: number | null, today = "2027-01-01", current = 44_168_111) => {
  const p = projectGoal({ target: 54_500_000, start: 40_000_000, current, deadline: "2027-12-31", today, pace, saving: null });
  return { p, arrives: arrivalDate(today, current, 54_500_000, pace) };
};

describe("the goal in plain answers", () => {
  it("gives the month today's pace gets there, and whether that's late", () => {
    const late = at(858_731);
    expect(paceAnswer(late.p, late.arrives)).toEqual({ text: "January 2028", tone: "late" });
    const good = at(2_000_000);
    expect(paceAnswer(good.p, good.arrives)?.tone).toBe("good");
  });
  it("names the months the pace is the average of", () => {
    const from = (date: string) => [{ asOfDate: date, net: 1 }, { asOfDate: "2026-12-31", net: 2 }];
    expect(paceBasis(from("2026-09-30"), "2027-01-01")).toBe("over the last three full months");
    expect(paceBasis(from("2026-11-12"), "2027-01-01")).toBe("since Nov 12");
  });
  it("says why there's no date", () => {
    expect(paceAnswer(at(null).p, null)?.text).toBe("Not enough history yet");
    expect(paceAnswer(at(-5).p, null)?.text).toBe("Not getting closer");
    expect(paceAnswer(at(1).p, null)?.text).toBe("Over 40 years away");
    expect(paceAnswer(at(1, "2028-02-01").p, null)).toBeNull();
  });
  it("offers a saving, a date or a target that each close the gap", () => {
    const { p, arrives } = at(858_731);
    const w = waysToBeOnTime(p, arrives, "2027-12-31")!;
    expect(w).toMatchObject({ per: "more a month", date: "2028-01-31", later: "1 month later" });
    expect(w.more).toBe(Math.ceil(p.shortBy!));
    expect(w.target! + w.lessBy).toBe(54_500_000);
    expect(projectGoal({ target: w.target!, start: 0, current: p.current, deadline: "2027-12-31", today: "2027-01-01", pace: 858_731, saving: null }).status).toBe("on_track");
    expect(projectGoal({ target: p.target, start: 0, current: p.current, deadline: w.date!, today: "2027-01-01", pace: 858_731, saving: null }).status).toBe("on_track");
  });
  it("leaves out a date or a target that isn't there, and all three when on track", () => {
    const down = at(-5_000);
    expect(waysToBeOnTime(down.p, down.arrives, "2027-12-31")).toMatchObject({ date: null, target: null });
    const good = at(2_000_000);
    expect(waysToBeOnTime(good.p, good.arrives, "2027-12-31")).toBeNull();
  });
  it("asks for the whole amount once the date is near", () => {
    const { p, arrives } = at(100_000, "2027-12-10", 54_000_000);
    expect(waysToBeOnTime(p, arrives, "2027-12-31")!.per).toBe("more by Dec 31");
  });
  it("dates the stops, ending on the goal", () => {
    const { p, arrives } = at(858_731);
    const stops = stopsOnTheWay("2027-01-01", p);
    expect(stops.at(-1)).toEqual({ cents: 54_500_000, date: arrives });
    expect(stops.length).toBeGreaterThan(1);
    expect(stopsOnTheWay("2027-01-01", at(null).p)).toEqual([]);
  });
});

describe("monthFacts", () => {
  const budget = { budgeted: 503_500, spent: 225_107, left: 278_393, perDay: 8_980, daysLeft: 31, overCount: 0 };
  const allowance = { perDay: 8_900, limit: "budget" as const, state: "ok" as const, shortBy: 0, reason: "", other: null };
  const payday = { date: "2027-01-15", source: "schedule" as const } as never;
  const facts = (o = {}) => monthFacts({ spent: 225_107, income: 0, budget, allowance, payday, ...o }, money);

  it("compares each figure with one thing", () => {
    expect(facts().map((f) => `${f.label}: ${f.note}`)).toEqual(["Spent: of $5035 budgeted", "Left to spend: 31 days left", "You can spend: a day, to stay in budget", "Came in: next pay Fri, Jan 15"]);
  });
  it("says what was spent outside the budgets, so the sums add up", () => {
    expect(facts({ spent: 235_107 })[0]!.note).toBe("$100 of it not in a budget");
  });
  it("only claims bills are set aside when cash is the limit", () => {
    expect(facts({ allowance: { ...allowance, limit: "cash" } })[2]!.note).toBe("a day, bills already set aside");
  });
  it("turns over budget and short of cash into how much", () => {
    expect(facts({ budget: { ...budget, left: -5_000 }, allowance: { ...allowance, state: "short", shortBy: 12_000 } }).slice(1, 3)).toMatchObject([{ label: "Over budget", cents: 5_000, over: true }, { label: "Cash is short", cents: 12_000, over: true }]);
  });
  it("leaves out what it can't answer", () => {
    expect(facts({ budget: null, allowance: null, payday: null }).map((f) => f.key)).toEqual(["spent", "income"]);
  });
});

describe("lists", () => {
  it("puts budgets that are over first, then the most spent, then the biggest", () => {
    const row = (name: string, spent: number, budget: number | null) => ({ id: name, name, spent, budget }) as CategoryMonths;
    expect(budgetsToShow([row("a", 0, 10), row("b", 50, 90), row("c", 9, 5), row("d", 0, 80), row("e", 99, null)]).map((r) => r.name)).toEqual(["c", "b", "d", "a"]);
  });
  it("starts at the first month with anything saved, and leaves out this one", () => {
    expect(monthsSaved([0, 0, 5, 0, -3, 9].map((saved) => ({ saved }))).map((m) => m.saved)).toEqual([5, 0, -3]);
  });
  it("names today and yesterday", () => {
    expect([dayWord("2027-01-01", "2027-01-01"), dayWord("2026-12-31", "2027-01-01"), dayWord("2026-12-30", "2027-01-01")]).toEqual(["today", "yesterday", "Dec 30"]);
  });
});
