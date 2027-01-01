import { describe, expect, it } from "vitest";
import { defaultDeadline, lastReached, reachedLine, goalAlertsFrom, goalDaysLeft, goalSkipKey, isNearDeadline, leadsWithNextGoal, monthlyNeed, monthsLeft, netWorthPace, nextGoalYear, projectGoal, reachedMark, savingPace, suggestCuts, suggestTarget } from "./goalMath";

describe("monthsLeft / defaultDeadline", () => {
  it("counts fractional months to the deadline and stops at 0", () => {
    expect(monthsLeft("2026-10-27", "2026-12-31")).toBeCloseTo(65 / (365.25 / 12), 5);
    expect(monthsLeft("2027-01-02", "2026-12-31")).toBe(0);
    expect(defaultDeadline("2026-10-27")).toBe("2026-12-31");
    expect(defaultDeadline("2026-12-25")).toBe("2027-12-31");
  });
});

describe("netWorthPace", () => {
  it("averages the last three full months", () => {
    const points = [
      { asOfDate: "2026-06-30", net: 100_000 },
      { asOfDate: "2026-09-30", net: 109_000 },
      { asOfDate: "2026-10-27", net: 115_000 },
    ];
    // End of Sep minus end of Jun, over 3 months; October's partial month is ignored.
    expect(netWorthPace(points, "2026-10-27")).toBe(3_000);
  });
  it("falls back to the history there is, scaled to a month", () => {
    const pace = netWorthPace([{ asOfDate: "2026-09-27", net: 100_000 }, { asOfDate: "2026-10-27", net: 103_000 }], "2026-10-27");
    expect(pace).toBeCloseTo(3_000 * (365.25 / 12 / 30), 5);
  });
  it("is null with under 28 days of history", () => {
    expect(netWorthPace([{ asOfDate: "2026-10-20", net: 1 }, { asOfDate: "2026-10-27", net: 2 }], "2026-10-27")).toBeNull();
    expect(netWorthPace([], "2026-10-27")).toBeNull();
  });
});

describe("savingPace", () => {
  it("averages income − spend over the last three full months", () => {
    const months = [
      { month: "2026-06-01", income: 9, spend: 9 },
      { month: "2026-07-01", income: 500, spend: 200 },
      { month: "2026-08-01", income: 500, spend: 300 },
      { month: "2026-09-01", income: 500, spend: 400 },
      { month: "2026-10-01", income: 0, spend: 999 },
    ];
    expect(savingPace(months, "2026-10-27")).toBe(200);
    expect(savingPace([], "2026-10-27")).toBeNull();
  });
});

describe("projectGoal", () => {
  const base = { target: 200_000, start: 150_000, deadline: "2026-12-31", today: "2026-10-27", saving: 3_000 };
  it("is on track when the projection reaches the target", () => {
    const p = projectGoal({ ...base, current: 186_000, pace: 7_200 });
    expect(p.status).toBe("on_track");
    expect(p.gap).toBe(14_000);
    expect(p.progress).toBeCloseTo(36 / 50, 5);
    expect(p.projected).toBeGreaterThan(200_000);
    expect(p.shortBy).toBeNull();
  });
  it("is off track with the monthly shortfall", () => {
    const p = projectGoal({ ...base, current: 180_000, pace: 4_000 });
    expect(p.status).toBe("off_track");
    expect(p.shortBy).toBeCloseTo(p.neededPerMonth! - 4_000, 5);
  });
  it("reached, ended and unknown", () => {
    expect(projectGoal({ ...base, current: 200_000, pace: 0 }).status).toBe("reached");
    expect(projectGoal({ ...base, today: "2027-01-02", current: 190_000, pace: 1 }).status).toBe("ended");
    expect(projectGoal({ ...base, current: 190_000, pace: null }).status).toBe("unknown");
  });
});

describe("suggestCuts", () => {
  const rows = [
    { key: "shop", label: "Shopping", avgMonthly: 45_000 },
    { key: "dine", label: "Dining", avgMonthly: 60_000 },
    { key: "fun", label: "Entertainment", avgMonthly: 10_000 },
  ];
  it("trims the biggest categories by a fifth until the need is covered", () => {
    expect(suggestCuts(rows, 15_000).map((c) => [c.key, c.save])).toEqual([["dine", 12_000], ["shop", 9_000]]);
    expect(suggestCuts(rows, 0)).toEqual([]);
  });
});

describe("near the deadline", () => {
  const goal = (today: string, current = 4_436_210) => projectGoal({ target: 4_500_000, start: 3_000_000, current, deadline: "2026-12-31", today, pace: 100_000, saving: 80_000 });
  it("stops quoting a monthly amount under two months out", () => {
    const p = goal("2026-12-25");
    expect(isNearDeadline(p)).toBe(true);
    expect(goalDaysLeft(p)).toBe(7);
    expect(monthlyNeed(p)).toBeNull();
    // The raw figure is what it used to say: a $638 gap read as thousands a month.
    expect(p.neededPerMonth!).toBeGreaterThan(300_000);
  });
  it("keeps it with time to act, and drops it once reached or ended", () => {
    expect(monthlyNeed(goal("2026-08-01"))).toBeGreaterThan(0);
    expect(monthlyNeed(goal("2026-08-01", 4_600_000))).toBeNull();
    expect(isNearDeadline(goal("2026-12-25", 4_600_000))).toBe(false);
    expect(goalDaysLeft(goal("2027-01-05"))).toBe(0);
  });
});

describe("goalAlertsFrom", () => {
  const from = (startDate: string, deadline = "2027-12-31") => goalAlertsFrom({ startDate, deadline });
  it("waits a month from the day the goal starts", () => {
    expect(from("2027-01-01")).toBe("2027-02-01");
    expect(from("2027-06-15")).toBe("2027-07-15");
    expect(from("2026-10-27", "2026-12-31")).toBe("2026-11-27");
  });
  it("counts a goal set in December for next year from Jan 1", () => {
    expect(from("2026-12-20")).toBe("2027-02-01");
    expect(from("2027-12-05")).toBe("2028-01-05");
  });
  it("stops at the end of a shorter month", () => {
    expect(from("2027-01-31")).toBe("2027-02-28");
  });
});

describe("a reached goal", () => {
  const points = [
    { asOfDate: "2026-02-01", net: 4_600_000 },
    { asOfDate: "2026-12-12", net: 4_510_000 },
    { asOfDate: "2026-12-20", net: 4_482_000 },
  ];
  it("remembers the day it was passed, through a dip, from the goal's own start", () => {
    expect(lastReached(points, 4_500_000, "2026-03-04")).toBe("2026-12-12");
    expect(lastReached(points, 5_000_000, "2026-03-04")).toBeNull();
  });
  it("uses the latest climb past the target when it dropped in between", () => {
    const p = (asOfDate: string, net: number) => ({ asOfDate, net });
    const dipped = [p("2026-10-28", 90), p("2026-10-29", 101), p("2026-10-30", 105), p("2026-11-10", 95), p("2026-12-12", 100), p("2026-12-20", 110)];
    expect(lastReached(dipped, 100, "2026-01-01")).toBe("2026-12-12");
    expect(lastReached([...dipped, p("2026-12-24", 99)], 100, "2026-01-01")).toBe("2026-12-12");
    expect(lastReached(dipped, 100, "2026-10-30")).toBe("2026-12-12");
    expect(lastReached(dipped.slice(1, 3), 100, "2026-01-01")).toBe("2026-10-29");
  });
  it("says when it was reached, as a date", () => {
    expect(reachedLine("2026-10-29")).toBe(" Reached Oct\u00a029.");
    expect(reachedLine(null)).toBe("");
  });
  it("leads with next year from November", () => {
    expect(leadsWithNextGoal("2026-12-31", "2026-10-31")).toBe(false);
    expect(leadsWithNextGoal("2026-12-31", "2026-11-01")).toBe(true);
    expect(nextGoalYear("2026-12-31", "2026-12-25")).toBe(2027);
    expect(nextGoalYear("2026-12-31", "2027-02-01")).toBe(2027);
    expect(nextGoalYear("2025-12-31", "2027-02-01")).toBe(2027);
  });
  it("remembers a skip for this goal and target, and asks again in November", () => {
    const g = { id: "g", targetCents: 100, deadline: "2026-12-31" };
    expect(goalSkipKey(g, "2026-06-01")).toBe(goalSkipKey(g, "2026-10-31"));
    expect(goalSkipKey({ ...g, targetCents: 200 }, "2026-06-01")).not.toBe(goalSkipKey(g, "2026-06-01"));
    expect(goalSkipKey(g, "2026-11-01")).not.toBe(goalSkipKey(g, "2026-10-31"));
    expect(goalSkipKey(g, "2026-11-01")).toBe(goalSkipKey(g, "2026-12-31"));
  });
  it("marks the target on the bar", () => {
    expect(reachedMark(0, 80, 100)).toBeCloseTo(0.8);
    expect(reachedMark(100, 100, 100)).toBe(1);
  });
});

describe("suggestTarget", () => {
  it("rounds up from where the pace lands", () => {
    expect(suggestTarget({ current: 4_536_210, pace: 100_000, months: 12 })).toBe(5_750_000);
    expect(suggestTarget({ current: 4_536_210, pace: -5_000, months: 12 })).toBe(4_800_000);
    expect(suggestTarget({ current: 0, pace: null, months: 12 })).toBeNull();
  });
});
