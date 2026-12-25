import { describe, it, expect } from "vitest";
import { detectRecurringStreams, normalizeMerchantKey, settleStreams, type RecurringCandidate } from "./recurringDetection";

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

describe("settleStreams", () => {
  const bill = (id: string, postedDate: string, amount = -6781, more: Partial<RecurringCandidate> = {}) =>
    tx({ id, postedDate, amount, merchantKey: "rogers wireless", description: "Rogers Wireless", ...more });
  const past = [bill("a", "2026-09-25"), bill("b", "2026-10-25"), bill("c", "2026-11-24")];
  const run = (extra: RecurringCandidate[], now = "2026-12-25") => {
    const all = [...past, ...extra];
    return settleStreams(detectRecurringStreams(all, now), all, now);
  };

  it("is still due when nothing has been charged", () => {
    expect(run([])[0]).toMatchObject({ lastDate: "2026-11-24", predictedNextDate: "2026-12-24" });
  });
  it("moves on when the total changed", () => {
    expect(run([bill("d", "2026-12-23", -7345)])[0]).toMatchObject({ lastDate: "2026-12-23", predictedNextDate: "2027-01-22", status: "active", averageAmount: -6781 });
  });
  it("moves on for a pending charge, without keeping its id", () => {
    const [s] = run([bill("d", "2026-12-24", -6781, { pending: true })]);
    expect(s).toMatchObject({ lastDate: "2026-12-24", transactionIds: ["a", "b", "c"] });
  });
  it("moves on for the same amount under a shorter name or on another card", () => {
    expect(run([bill("d", "2026-12-24", -6781, { merchantKey: "rogers" })])[0]!.lastDate).toBe("2026-12-24");
    expect(run([bill("d", "2026-12-24", -6781, { accountId: "visa" })])[0]!.lastDate).toBe("2026-12-24");
  });
  it("isn't fooled by another purchase there, a refund, or last cycle", () => {
    for (const other of [bill("d", "2026-12-23", -1500), bill("d", "2026-12-23", 6781), bill("d", "2026-12-10", -7000), bill("d", "2026-12-24", -7345, { accountId: "visa" })]) {
      expect(run([other])[0]!.lastDate).toBe("2026-11-24");
    }
  });
  it("keeps the current price's stream over an old one", () => {
    const old = [bill("x", "2026-03-25", -5000), bill("y", "2026-04-25", -5000), bill("z", "2026-05-25", -5000)];
    const all = [...past, ...old];
    const s = settleStreams(detectRecurringStreams(all, "2026-12-20"), all, "2026-12-20");
    expect(s).toHaveLength(1);
    expect(s[0]!.averageAmount).toBe(-6781);
  });
});
