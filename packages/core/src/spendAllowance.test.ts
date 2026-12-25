import { describe, expect, it } from "vitest";
import { spendAllowance } from "./spendAllowance";
import type { MonthSummary } from "./budgetView";

const money = (c: number) => `$${(c / 100).toFixed(2)}`;
const budget = (o: Partial<MonthSummary> = {}): MonthSummary => ({ budgeted: 140_000, spent: 104_224, left: 35_776, perDay: 5_110, daysLeft: 7, overCount: 0, ...o });
const safe = (o: object = {}) => ({
  amount: 147_400,
  perDay: 29_480,
  window: { start: "2026-12-25", end: "2026-12-29", days: 5 },
  payday: { date: "2026-12-30", source: "paycheque" as const },
  cash: [{ id: "a", name: "Chequing", balance: 1 }],
  ...o,
});

describe("spendAllowance", () => {
  it("takes the budget when it allows less, and still says what cash there is", () => {
    expect(spendAllowance(budget(), safe(), money)).toEqual({
      perDay: 5_100,
      limit: "budget",
      state: "ok",
      shortBy: 0,
      reason: "Your budget is the limit: $357.76 left for 7 days.",
      other: "Safe to spend: $1474.00 until payday, Wed, Dec 30.",
    });
  });
  it("takes cash when it allows less", () => {
    const a = spendAllowance(budget(), safe({ amount: 10_000, perDay: 2_050 }), money)!;
    expect([a.limit, a.perDay, a.other]).toEqual(["cash", 2_000, "Budget: $357.76 left for 7 days."]);
  });
  it("uses the one there is", () => {
    expect(spendAllowance(null, safe(), money)).toMatchObject({ limit: "cash", perDay: 29_400, other: null });
    expect(spendAllowance(budget(), null, money)).toMatchObject({ limit: "budget", perDay: 5_100, other: null });
    expect(spendAllowance(budget({ budgeted: 0 }), safe({ cash: [] }), money)).toBeNull();
  });
  it("says a spent budget is spent, not a negative amount a day", () => {
    expect(spendAllowance(budget({ left: -4_000, perDay: null }), safe(), money)).toMatchObject({ perDay: 0, limit: "budget", state: "spent", reason: "Your budget is the limit: $40.00 over this month." });
  });
  it("puts a cash shortfall before any budget", () => {
    expect(spendAllowance(budget(), safe({ amount: -21_000, perDay: null }), money)).toMatchObject({ state: "short", shortBy: 21_000, limit: "cash", reason: "Cash won't cover what's due before payday, Wed, Dec 30." });
  });
});
