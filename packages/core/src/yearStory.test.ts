import { describe, expect, it } from "vitest";
import { buildYearReview, type YearReviewInput } from "./yearReview";
import { storyText, yearStory, yearStoryRecap } from "./yearStory";

const input = (over: Partial<YearReviewInput> = {}): YearReviewInput => ({
  year: 2026,
  today: "2027-01-01",
  months: Array.from({ length: 12 }, (_, i) => ({ month: `2026-${String(i + 1).padStart(2, "0")}-01`, income: 500_000, spend: 300_000 + i * 10_000 })),
  categories: [{ key: "a", label: "Rent", colorSlot: 1, total: 1_800_000 }, { key: "b", label: "Dining", colorSlot: 2, total: 1_200_000 }],
  merchants: [
    { key: "x", label: "Landlord", colorSlot: 1, total: 1_800_000, count: 12 },
    { key: "y", label: "Starbucks", colorSlot: 2, total: 91_200, count: 143 },
  ],
  netWorthStart: { date: "2026-01-01", net: 5_000_000 },
  netWorthNow: 8_000_000,
  subscriptions: { activeCount: 0, monthlyTotal: 0 },
  transactionCount: 1204,
  netWorthPoints: [{ asOfDate: "2026-01-01", net: 5_000_000 }, { asOfDate: "2026-06-30", net: 6_000_000 }, { asOfDate: "2026-12-11", net: 7_600_000 }, { asOfDate: "2026-12-31", net: 8_000_000 }],
  goal: { targetCents: 7_500_000, startCents: 5_000_000, startDate: "2026-01-01" },
  ...over,
});
const story = (over: Partial<YearReviewInput> = {}) => yearStory(buildYearReview(input(over)));
const at = (key: string, over: Partial<YearReviewInput> = {}) => {
  const s = story(over).find((x) => x.key === key);
  return s && [s.lead, s.big, s.note].map((p) => storyText(p).replace(/\u00a0/g, " "));
};

describe("yearStory", () => {
  it("tells a full year in order", () => {
    expect(story().map((s) => s.key)).toEqual(["cover", "months", "categories", "visits", "kept", "networth", "goal", "end"]);
    expect(at("cover")![2]).toBe("1,204 transactions over 12 months.");
    expect(at("months")).toEqual(["Your biggest month was", "December", "$4,100.00 spent. January was the calmest, at $3,000.00."]);
    expect(at("visits")).toEqual(["The place you paid most often", "Starbucks", "143 times, for $912.00 in all."]);
    expect(at("goal")).toEqual(["You reached your goal", "$75,000.00", "Passed on Dec 11."]);
  });
  it("leaves out what the year has no data for", () => {
    expect(story({ goal: null, netWorthStart: null, merchants: [] }).map((s) => s.key)).toEqual(["cover", "months", "categories", "kept", "end"]);
    expect(story({ months: [] })).toEqual([]);
    expect(story({ today: "2026-12-31" })).toEqual([]);
  });
  it("says when the record starts partway through", () => {
    expect(at("cover", { months: input().months.slice(8) })![2]).toBe("1,204 transactions since September.");
  });
  it("is plain about an overspent year and a missed goal", () => {
    expect(at("kept", { months: input().months.map((m) => ({ ...m, income: 300_000 })) })![0]).toBe("You spent");
    expect(at("goal", { goal: { targetCents: 9_000_000, startCents: 5_000_000, startDate: "2026-01-01" } })).toEqual(["You got", "75%", "of the way to $90,000.00. $10,000.00 to go."]);
    const dipped = [{ asOfDate: "2026-06-01", net: 9_500_000 }, { asOfDate: "2026-12-31", net: 8_000_000 }];
    expect(at("goal", { goal: { targetCents: 9_000_000, startCents: 5_000_000, startDate: "2026-01-01" }, netWorthPoints: dipped })![2]).toBe("on Jun 1, and ended the year $10,000.00 under.");
  });
  it("hides only private amounts", () => {
    const kept = story().find((s) => s.key === "kept")!;
    expect(storyText(kept.big, true)).toBe("hidden");
    expect(storyText(story().find((s) => s.key === "months")!.note, true)).toContain("$4,100.00");
  });
  it("closes on a short recap", () => {
    expect(yearStoryRecap(buildYearReview(input())).map((x) => x.label)).toEqual(["Kept", "Net worth", "Most went to", "Biggest month"]);
  });
});

describe("the year's extras", () => {
  it("compares with the year before and finds the best month", () => {
    const r = buildYearReview(input({ previous: { income: 1, spend: 4_000_000 } }));
    expect(r.spendChange).toBeCloseTo((r.spend - 4_000_000) / 4_000_000);
    expect(r.bestMonth).toMatchObject({ label: "January", saved: 200_000 });
    expect(r.netWorthLine).toEqual([5_000_000, 6_000_000, 8_000_000]);
    expect(buildYearReview(input()).spendChange).toBeNull();
  });
});
