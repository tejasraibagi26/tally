import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildYearReview } from "@tally/core/yearReview";

import { yearGoalLine, yearReviewEmailDue, yearReviewEmailHtml, yearReviewSentKey } from "./yearReviewEmail";

const review = (over = {}) =>
  buildYearReview({
    year: 2026,
    today: "2027-01-01",
    months: [
      { month: "2026-11-01", income: 500_000, spend: 300_000 },
      { month: "2026-12-01", income: 500_000, spend: 420_000 },
    ],
    categories: [{ key: "r", label: "Food & <drink>", colorSlot: 1, total: 200_000 }],
    merchants: [],
    netWorthStart: { date: "2026-01-01", net: 3_350_000 },
    netWorthNow: 4_536_210,
    subscriptions: { activeCount: 0, monthlyTotal: 0 },
    transactionCount: 10,
    ...over,
  });
const opts = { name: "Sam", goalTarget: 4_500_000, appUrl: "https://t.example", userId: "u1" };

describe("year in review email", () => {
  beforeEach(() => void vi.stubEnv("AUTH_SECRET", "test-secret"));
  afterEach(() => void vi.unstubAllEnvs());

  it("is due on January 1 only", () => {
    expect(yearReviewEmailDue("2026-12-31")).toBeNull();
    expect(yearReviewEmailDue("2027-01-01")).toBe(2026);
    expect(yearReviewEmailDue("2027-01-02")).toBeNull();
    expect(yearReviewEmailDue("2027-02-01")).toBeNull();
  });
  it("is filed where no monthly recap can be", () => {
    expect(yearReviewSentKey(2026)).toBe("2026-12-31");
  });
  it("says how the goal ended", () => {
    expect(yearGoalLine(4_500_000, 4_536_210)).toBe("You passed your $45,000.00 goal.");
    expect(yearGoalLine(4_600_000, 4_536_210)).toBe("You finished $637.90 short of your $46,000.00 goal.");
    expect(yearGoalLine(null, 1)).toBeNull();
  });
  it("has the headlines, escapes names, and opens the app at that year", () => {
    const html = yearReviewEmailHtml(review(), opts);
    expect(html).toContain("You kept <strong>$2,800.00</strong>");
    expect(html).toContain("Up $11,862.10 over the year.");
    expect(html).toContain("December, $4,200.00");
    expect(html).toContain("Food &amp; &lt;drink&gt;");
    expect(html).toContain("https://t.example/open?to=%2Fyear-in-review%3Fyear%3D2026");
  });
  it("copes with an overspent year and no net worth history", () => {
    const html = yearReviewEmailHtml(review({ months: [{ month: "2026-12-01", income: 100, spend: 300 }], netWorthStart: null }), { ...opts, name: null });
    expect(html).toContain("You spent <strong>$2.00</strong> more than came in.");
    expect(html).not.toContain("Net worth at the end");
  });
});
