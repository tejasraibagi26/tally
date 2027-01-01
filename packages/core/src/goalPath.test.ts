import { describe, expect, it } from "vitest";
import { arrivalDate, checkpoints, dateMove, explainMove, savingRoom, spanLabel, timeliness, pathShape } from "./goalPath";

describe("arrivalDate", () => {
  it("adds the months the gap takes at this pace", () => {
    expect(arrivalDate("2026-01-01", 0, 1_200_00, 100_00)).toBe("2027-01-02");
  });
  it("is today once reached, and null when the pace never gets there", () => {
    expect(arrivalDate("2026-01-01", 500, 500, null)).toBe("2026-01-01");
    expect(arrivalDate("2026-01-01", 0, 500, 0)).toBeNull();
    expect(arrivalDate("2026-01-01", 0, 500, -5)).toBeNull();
    expect(arrivalDate("2026-01-01", 0, 1_000_000, 1)).toBeNull();
  });
});

describe("dates in words", () => {
  it("says early, late or on time", () => {
    expect(timeliness("2027-12-29", "2027-12-31")).toBe("right on time");
    expect(timeliness("2028-01-02", "2027-12-31")).toBe("a few days late");
    expect(timeliness("2027-08-31", "2027-12-31")).toBe("4 months early");
    expect(timeliness("2028-01-21", "2027-12-31")).toBe("3 weeks late");
  });
  it("counts weeks, then months", () => {
    expect(spanLabel(-7)).toBe("1 week");
    expect(spanLabel(61)).toBe("2 months");
  });
  it("ignores a move of a few days", () => {
    expect(dateMove("2027-01-01", "2027-01-03")).toBeNull();
    expect(dateMove("2027-03-01", "2027-01-01")).toEqual({ span: "8 weeks", later: false });
  });
});

describe("explainMove", () => {
  const base = { then: "2026-01-01", today: "2026-02-01", target: 100_000, netThen: 0, paceThen: 5_000 };
  it("blames a month that added less than usual", () => {
    expect(explainMove({ ...base, net: 1_000, pace: 5_000 })).toMatchObject({ later: true, cause: "month" });
  });
  it("blames a usual month that shrank", () => {
    expect(explainMove({ ...base, net: 5_000, pace: 4_000 })).toMatchObject({ later: true, cause: "pace" });
  });
  it("says nothing when it hasn't moved, or there was no date", () => {
    expect(explainMove({ ...base, net: 5_000, pace: 5_000 })).toBeNull();
    expect(explainMove({ ...base, net: 5_000, pace: 5_000, paceThen: null })).toBeNull();
  });
});

describe("checkpoints", () => {
  it("picks at most three round numbers, clear of both ends", () => {
    const stops = checkpoints(18_612_300, 23_000_000);
    expect(stops.length).toBeGreaterThan(0);
    expect(stops.length).toBeLessThanOrEqual(3);
    for (const s of stops) expect(s > 18_612_300 && s < 23_000_000).toBe(true);
  });
  it("has none once reached", () => expect(checkpoints(10, 10)).toEqual([]));
});

describe("savingRoom", () => {
  it("compares the usual month with the lowest", () => {
    expect(savingRoom([100, 200, 300, 400, 500])).toEqual({ usual: 400, low: 100, lowIndex: 0, room: 300 });
  });
  it("isn't thrown by one big purchase", () => {
    expect(savingRoom([300, 320, 5_479, 310])).toMatchObject({ usual: 320, room: 20 });
  });
  it("has no answer without three months of steady spending", () => {
    expect(savingRoom([100, 200])).toBeNull();
    expect(savingRoom([100, 0, 300])).toBeNull();
  });
});

describe("pathShape", () => {
  const points = [
    { asOfDate: "2026-01-01", net: 100_000 },
    { asOfDate: "2026-07-01", net: 150_000 },
  ];
  const base = { today: "2026-12-29", points, current: 200_000, target: 300_000, deadline: "2027-12-31" };

  it("runs from the first day to today, then on to where the pace meets the goal", () => {
    const s = pathShape({ ...base, arrives: "2028-03-01" })!;
    expect(s.from).toBe("2026-01-01");
    expect(s.past[0]!.x).toBe(0);
    expect(s.past.at(-1)).toEqual(s.today);
    expect(s.goalY).toBe(0);
    expect(s.today.x).toBeLessThan(s.arriveX!);
    expect(s.arriveX!).toBeLessThan(1);
    expect(s.end).toBe("2028-03-01");
  });

  it("draws no road ahead when the pace never gets there", () => {
    const s = pathShape({ ...base, arrives: null })!;
    expect(s.arriveX).toBeNull();
  });

  it("lets a far-off arrival run off the edge", () => {
    expect(pathShape({ ...base, arrives: "2060-01-01" })!.arriveX!).toBeGreaterThan(1);
  });

  it("needs two days of net worth", () => {
    expect(pathShape({ ...base, points: points.slice(0, 1), arrives: null })).toBeNull();
  });
});
