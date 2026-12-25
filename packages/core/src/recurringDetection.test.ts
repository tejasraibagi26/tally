import { describe, it, expect } from "vitest";
import { detectRecurringStreams, latestPerMerchant, nextAfterPayment, normalizeMerchantKey, paymentFor, type RecurringCandidate } from "./recurringDetection";

function tx(overrides: Partial<RecurringCandidate>): RecurringCandidate {
  return {
    id: "t1",
    accountId: "acct_checking",
    categoryId: null,
    merchantKey: "netflix",
    description: "NETFLIX.COM",
    amount: -1549,
    postedDate: "2026-01-01",
    ...overrides,
  };
}

describe("normalizeMerchantKey", () => {
  it("strips a trailing store number", () => {
    expect(normalizeMerchantKey("WHOLEFDS MKT #103")).toBe("wholefds mkt");
  });

  it("strips a trailing reference code after an asterisk", () => {
    expect(normalizeMerchantKey("AMAZON.COM*A1B2C3")).toBe("amazon.com");
  });

  it("lowercases and collapses whitespace", () => {
    expect(normalizeMerchantKey("Netflix   Inc")).toBe("netflix inc");
  });
});

describe("detectRecurringStreams", () => {
  it("does not promote 2 monthly occurrences more than 3 days off the same day of the month", () => {
    const txs = [tx({ id: "1", postedDate: "2026-01-01" }), tx({ id: "2", postedDate: "2026-02-05" })];
    expect(detectRecurringStreams(txs, "2026-02-15")).toHaveLength(0);
  });

  it("promotes 2 charges with the same name, amount and day in back-to-back months", () => {
    const txs = [tx({ id: "1", postedDate: "2026-08-14" }), tx({ id: "2", postedDate: "2026-09-14" })];
    const streams = detectRecurringStreams(txs, "2026-09-20");
    expect(streams).toHaveLength(1);
    expect(streams[0]).toMatchObject({ frequency: "monthly", status: "active", predictedNextDate: "2026-10-15" });
    expect(streams[0]!.confidence).toBeLessThan(0.5);
  });

  it("allows the second charge up to 3 days either side of the same day", () => {
    const later = [tx({ id: "1", postedDate: "2026-08-14" }), tx({ id: "2", postedDate: "2026-09-17" })];
    const earlier = [tx({ id: "1", postedDate: "2026-08-14" }), tx({ id: "2", postedDate: "2026-09-11" })];
    expect(detectRecurringStreams(later, "2026-09-20")).toHaveLength(1);
    expect(detectRecurringStreams(earlier, "2026-09-20")).toHaveLength(1);
  });

  it("matches across a month boundary when the posting slips into the next month", () => {
    const txs = [tx({ id: "1", postedDate: "2026-08-30" }), tx({ id: "2", postedDate: "2026-10-01" })];
    expect(detectRecurringStreams(txs, "2026-10-02")).toHaveLength(1);
  });

  it("compares the billed (authorized) date over the posted date when there is one", () => {
    const txs = [
      tx({ id: "1", postedDate: "2026-08-14", billedDate: "2026-08-14" }),
      tx({ id: "2", postedDate: "2026-09-20", billedDate: "2026-09-14" }), // posted 6 days late
    ];
    expect(detectRecurringStreams(txs, "2026-09-21")).toHaveLength(1);
  });

  it("treats a day past the end of a shorter month as its last day", () => {
    const txs = [tx({ id: "1", postedDate: "2026-01-31" }), tx({ id: "2", postedDate: "2026-02-28" })];
    expect(detectRecurringStreams(txs, "2026-03-01")).toHaveLength(1);
  });

  it("does not promote a same-day monthly pair whose amounts differ by a cent", () => {
    const txs = [tx({ id: "1", amount: -1549, postedDate: "2026-08-14" }), tx({ id: "2", amount: -1550, postedDate: "2026-09-14" })];
    expect(detectRecurringStreams(txs, "2026-09-20")).toHaveLength(0);
  });

  it("does not promote a same-day monthly pair whose names differ", () => {
    const txs = [tx({ id: "1", postedDate: "2026-08-14" }), tx({ id: "2", description: "Netflix", postedDate: "2026-09-14" })];
    expect(detectRecurringStreams(txs, "2026-09-20")).toHaveLength(0);
  });

  it("does not promote a same-day pair two months apart", () => {
    const txs = [tx({ id: "1", postedDate: "2026-07-14" }), tx({ id: "2", postedDate: "2026-09-14" })];
    expect(detectRecurringStreams(txs, "2026-09-20")).toHaveLength(0);
  });

  it("promotes 3 monthly-cadence occurrences to an active stream", () => {
    const txs = [
      tx({ id: "1", postedDate: "2026-01-01" }),
      tx({ id: "2", postedDate: "2026-02-01" }),
      tx({ id: "3", postedDate: "2026-03-01" }),
    ];
    const streams = detectRecurringStreams(txs, "2026-03-05");
    expect(streams).toHaveLength(1);
    expect(streams[0]).toMatchObject({ frequency: "monthly", status: "active" });
    expect(streams[0]!.transactionIds).toEqual(["1", "2", "3"]);
  });

  it("classifies a weekly cadence correctly", () => {
    const txs = [
      tx({ id: "1", postedDate: "2026-01-01" }),
      tx({ id: "2", postedDate: "2026-01-08" }),
      tx({ id: "3", postedDate: "2026-01-15" }),
      tx({ id: "4", postedDate: "2026-01-22" }),
    ];
    const streams = detectRecurringStreams(txs, "2026-01-25");
    expect(streams[0]?.frequency).toBe("weekly");
  });

  it("rejects an unstable interval (gaps vary by more than 4 days)", () => {
    const txs = [
      tx({ id: "1", postedDate: "2026-01-01" }),
      tx({ id: "2", postedDate: "2026-01-20" }), // 19 days
      tx({ id: "3", postedDate: "2026-03-01" }), // 40 days
    ];
    expect(detectRecurringStreams(txs, "2026-03-05")).toHaveLength(0);
  });

  it("does not cluster different merchants on the same account together", () => {
    const txs = [
      tx({ id: "1", merchantKey: "netflix", postedDate: "2026-01-01" }),
      tx({ id: "2", merchantKey: "spotify", postedDate: "2026-01-15" }),
      tx({ id: "3", merchantKey: "netflix", postedDate: "2026-02-01" }),
      tx({ id: "4", merchantKey: "spotify", postedDate: "2026-02-15" }),
      tx({ id: "5", merchantKey: "netflix", postedDate: "2026-03-01" }),
      tx({ id: "6", merchantKey: "spotify", postedDate: "2026-03-15" }),
    ];
    const streams = detectRecurringStreams(txs, "2026-03-20");
    expect(streams).toHaveLength(2);
    expect(streams.map((s) => s.merchantKey).sort()).toEqual(["netflix", "spotify"]);
  });

  it("does not cluster the same merchant across two different accounts", () => {
    const txs = [
      tx({ id: "1", accountId: "checking", postedDate: "2026-01-01" }),
      tx({ id: "2", accountId: "credit", postedDate: "2026-01-01" }),
      tx({ id: "3", accountId: "checking", postedDate: "2026-02-01" }),
      tx({ id: "4", accountId: "credit", postedDate: "2026-02-08" }),
      tx({ id: "5", accountId: "checking", postedDate: "2026-03-01" }),
    ];
    // Only "checking" has 3 occurrences ("credit"'s two are a week off the same day of the month).
    expect(detectRecurringStreams(txs, "2026-03-05")).toHaveLength(1);
  });

  it("marks a stream at_risk once it's more than 10 days past the predicted date", () => {
    const txs = [
      tx({ id: "1", postedDate: "2026-01-01" }),
      tx({ id: "2", postedDate: "2026-02-01" }),
      tx({ id: "3", postedDate: "2026-03-01" }),
    ];
    // predicted next ~2026-04-01 (30-day cadence); 12 days past it.
    const streams = detectRecurringStreams(txs, "2026-04-13");
    expect(streams[0]?.status).toBe("at_risk");
  });

  it("marks a stream cancelled after missing roughly two cycles", () => {
    const txs = [
      tx({ id: "1", postedDate: "2026-01-01" }),
      tx({ id: "2", postedDate: "2026-02-01" }),
      tx({ id: "3", postedDate: "2026-03-01" }),
    ];
    const streams = detectRecurringStreams(txs, "2026-05-15");
    expect(streams[0]?.status).toBe("cancelled");
  });

  it("preserves the sign of the amount (expenses negative)", () => {
    const txs = [
      tx({ id: "1", amount: -1200, postedDate: "2026-01-01" }),
      tx({ id: "2", amount: -1200, postedDate: "2026-02-01" }),
      tx({ id: "3", amount: -1200, postedDate: "2026-03-01" }),
    ];
    expect(detectRecurringStreams(txs, "2026-03-05")[0]?.averageAmount).toBe(-1200);
  });

  it("promotes a 2-occurrence annual pair (~365 day gap) to a low-confidence candidate", () => {
    const txs = [
      tx({ id: "1", amount: -13900, postedDate: "2025-03-10" }),
      tx({ id: "2", amount: -13900, postedDate: "2026-03-12" }), // 367 days later
    ];
    const streams = detectRecurringStreams(txs, "2026-03-15");
    expect(streams).toHaveLength(1);
    expect(streams[0]).toMatchObject({ frequency: "annual", status: "active" });
    expect(streams[0]!.confidence).toBeLessThan(0.5);
  });

  it("does not promote a 2-occurrence pair outside the annual gap band", () => {
    const txs = [tx({ id: "1", postedDate: "2026-01-01" }), tx({ id: "2", postedDate: "2026-06-01" })]; // ~151 days
    expect(detectRecurringStreams(txs, "2026-06-05")).toHaveLength(0);
  });

  it("keeps confidence within [0, 1]", () => {
    const txs = [
      tx({ id: "1", postedDate: "2026-01-01" }),
      tx({ id: "2", postedDate: "2026-02-01" }),
      tx({ id: "3", postedDate: "2026-03-01" }),
    ];
    const confidence = detectRecurringStreams(txs, "2026-03-05")[0]!.confidence;
    expect(confidence).toBeGreaterThanOrEqual(0);
    expect(confidence).toBeLessThanOrEqual(1);
  });
});

describe("paymentFor", () => {
  const charge = (postedDate: string, amount = -6781, more: Partial<RecurringCandidate> = {}) =>
    tx({ id: postedDate + amount, postedDate, amount, merchantKey: "rogers wireless", ...more });
  const bill = { merchantKey: "rogers wireless", accountId: "acct_checking", averageAmount: -6781, frequency: "monthly" as const, lastDate: "2026-11-24", dueDate: "2026-12-24" };
  const paidOn = (charges: RecurringCandidate[], b = {}) => paymentFor({ ...bill, ...b }, charges, "2026-12-25")?.postedDate ?? null;

  it("finds a changed total, an early or pending charge, another card, another form of the name", () => {
    expect(paidOn([charge("2026-12-23", -9500)])).toBe("2026-12-23");
    expect(paidOn([charge("2026-12-17")])).toBe("2026-12-17");
    expect(paidOn([charge("2026-12-24", -6781, { pending: true })])).toBe("2026-12-24");
    expect(paidOn([charge("2026-12-23", -7300, { accountId: "visa" })])).toBe("2026-12-23");
    expect(paidOn([charge("2026-12-23", -7300, { merchantKey: "rogers" })])).toBe("2026-12-23");
    expect(paidOn([charge("2026-12-23", -7300, { merchantKey: "rogers communications" })])).toBe("2026-12-23");
  });
  it("works for a bill the user added, which has no last charge", () => {
    expect(paidOn([charge("2026-12-23")], { lastDate: null })).toBe("2026-12-23");
    expect(paidOn([charge("2026-11-24")], { lastDate: null })).toBeNull();
  });
  it("isn't fooled by last cycle, a refund, another merchant or a far-off amount", () => {
    expect(paidOn([charge("2026-12-10")])).toBeNull();
    expect(paidOn([charge("2026-12-23", 6781)])).toBeNull();
    expect(paidOn([charge("2026-12-23", -6781, { merchantKey: "bell mobility" })])).toBeNull();
    expect(paidOn([charge("2026-12-23", -1500)])).toBeNull();
  });
  it("asks for a closer total where there are other purchases", () => {
    const shop = [charge("2026-12-02", -4000), charge("2026-12-23", -9500)];
    expect(paidOn(shop)).toBeNull();
    expect(paidOn([...shop, charge("2026-12-22", -7000)])).toBe("2026-12-22");
    const names = { merchantKey: "paypal spotify" };
    expect(paidOn([charge("2026-12-23", -6781, { merchantKey: "paypal steam" })], names)).toBeNull();
  });
  it("predicts the next one from the same gap", () => {
    expect(nextAfterPayment({ lastDate: "2026-11-24", predictedNextDate: "2026-12-24", frequency: "monthly" }, "2026-12-23")).toBe("2027-01-22");
  });
});

describe("latestPerMerchant", () => {
  it("keeps the current price's stream over an old one", () => {
    const run = (dates: string[], amount: number) => dates.map((d) => tx({ id: d, postedDate: d, amount }));
    const all = [...run(["2026-09-25", "2026-10-25", "2026-11-24"], -6781), ...run(["2026-03-25", "2026-04-25", "2026-05-25"], -5000)];
    const kept = latestPerMerchant(detectRecurringStreams(all, "2026-12-20"));
    expect(kept.map((s) => s.averageAmount)).toEqual([-6781]);
  });
});
