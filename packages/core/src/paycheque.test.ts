import { describe, it, expect } from "vitest";
import { detectPaycheques, primaryPaycheque, type IncomeDeposit } from "./paycheque";

let n = 0;
function dep(date: string, amount = 240000, name = "PAYROLL DEP 00123 ACME CORP"): IncomeDeposit {
  return { id: `d${n++}`, accountId: "chq", merchantName: null, name: name.replace("00123", String(1000 + n)), amount, date };
}

describe("detectPaycheques", () => {
  it("finds a biweekly paycheque whose reference number and amount move", () => {
    const found = detectPaycheques([dep("2026-09-04", 240000), dep("2026-09-18", 245000), dep("2026-10-02", 238000), dep("2026-10-16", 251000)], "2026-10-28");
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ cadence: "biweekly", nextDate: "2026-10-30", confident: true, label: "PAYROLL DEP ACME CORP" });
    expect(found[0]!.amount).toBe(245000);
  });

  it("leaves a one-off bonus out of the run", () => {
    const found = detectPaycheques([dep("2026-09-04"), dep("2026-09-18"), dep("2026-09-25", 900000), dep("2026-10-02"), dep("2026-10-16")], "2026-10-28");
    expect(found[0]).toMatchObject({ cadence: "biweekly", nextDate: "2026-10-30" });
    expect(found[0]!.depositIds).toHaveLength(4);
  });

  it("predicts semi-monthly pay from its anchors, weekend-shifted", () => {
    const found = detectPaycheques([dep("2026-08-14"), dep("2026-08-31"), dep("2026-09-15"), dep("2026-09-30"), dep("2026-10-15")], "2026-10-28");
    expect(found[0]).toMatchObject({ cadence: "semimonthly", nextDate: "2026-10-30", confident: true });
  });

  it("predicts monthly pay on its usual day", () => {
    const found = detectPaycheques([dep("2026-07-24"), dep("2026-08-25"), dep("2026-09-25"), dep("2026-10-23")], "2026-10-28");
    expect(found[0]).toMatchObject({ cadence: "monthly", nextDate: "2026-11-25", confident: true });
  });

  it("needs three deposits", () => {
    expect(detectPaycheques([dep("2026-10-02"), dep("2026-10-16")], "2026-10-28")).toHaveLength(0);
  });

  it("ignores an irregular payer", () => {
    expect(detectPaycheques([dep("2026-08-03"), dep("2026-08-29"), dep("2026-09-07"), dep("2026-10-20")], "2026-10-28")).toHaveLength(0);
  });

  it("isn't confident once a paycheque is overdue", () => {
    const found = detectPaycheques([dep("2026-08-21"), dep("2026-09-04"), dep("2026-09-18")], "2026-10-28");
    expect(found[0]!.confident).toBe(false);
    expect(primaryPaycheque(found)).toBeNull();
  });

  it("puts the bigger paycheque first", () => {
    const small = ["2026-09-04", "2026-09-18", "2026-10-02", "2026-10-16"].map((d) => dep(d, 50000, "SIDE GIG 00123 PAYOUT"));
    const big = ["2026-09-04", "2026-09-18", "2026-10-02", "2026-10-16"].map((d) => dep(d, 300000));
    expect(primaryPaycheque(detectPaycheques([...small, ...big], "2026-10-28"))!.amount).toBe(300000);
  });

  const run = (dates: string[], amount: (i: number) => number = () => 240000) => dates.map((d, i) => dep(d, amount(i)));
  const fridays = ["2026-07-24", "2026-08-07", "2026-08-21", "2026-09-04", "2026-09-18", "2026-10-02", "2026-10-16", "2026-10-30", "2026-11-13", "2026-11-27", "2026-12-11"];

  it("keeps biweekly pay that came a day early for a holiday, and predicts the usual day after it", () => {
    const [p] = detectPaycheques(run([...fridays.slice(-5), "2026-12-24"]), "2026-12-25");
    expect(p).toMatchObject({ cadence: "biweekly", nextDate: "2027-01-08", confident: true });
  });

  it("keeps pay whose posting day wobbles", () => {
    const [p] = detectPaycheques(run(["2026-10-16", "2026-10-29", "2026-11-13", "2026-11-26", "2026-12-11"]), "2026-12-20");
    expect(p).toMatchObject({ cadence: "biweekly", nextDate: "2026-12-24", confident: true });
  });

  it("follows a raise bigger than the usual swing", () => {
    const [p] = detectPaycheques(run(fridays, (i) => (i > 7 ? 290000 : 240000)), "2026-12-20");
    expect(p).toMatchObject({ cadence: "biweekly", nextDate: "2026-12-24", confident: true, amount: 290000 });
  });

  it("follows pay that moved to another account", () => {
    const rows = run(fridays).map((d, i) => (i > 8 ? { ...d, accountId: "new" } : d));
    const found = detectPaycheques(rows, "2026-12-20");
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ accountId: "new", nextDate: "2026-12-24", confident: true });
  });

  it("still tells twice-a-month from every other week", () => {
    expect(detectPaycheques(run(["2026-10-15", "2026-10-30", "2026-11-13", "2026-11-30", "2026-12-15"]), "2026-12-20")[0]).toMatchObject({ cadence: "semimonthly", nextDate: "2026-12-31", confident: true });
    expect(detectPaycheques(run(["2026-11-13", "2026-11-30", "2026-12-15"]), "2026-12-20")[0]).toMatchObject({ cadence: "semimonthly", confident: true });
  });

  it("stays unsure about pay that has stopped, even across accounts", () => {
    const rows = run(fridays.slice(0, 6)).map((d, i) => (i > 3 ? { ...d, accountId: "new" } : d));
    expect(primaryPaycheque(detectPaycheques(rows, "2026-12-20"))).toBeNull();
  });

  const adp = (date: string, more: Partial<IncomeDeposit> = {}): IncomeDeposit => ({ ...dep(date, 240000, "ADP"), merchantName: "ADP Paycheck", ...more });
  const interest = ["2026-09-30", "2026-10-31", "2026-11-30"].map((d) => ({ ...dep(d, 200, "INTEREST PAID"), merchantName: "Interest" }));
  const steady = (rows: IncomeDeposit[], today = "2026-12-25") => primaryPaycheque(detectPaycheques(rows, today));

  it("never takes interest for pay", () => {
    expect(detectPaycheques(interest, "2026-12-25")).toHaveLength(0);
  });
  it("doesn't let small steady income stand in for a bigger unsteady payer", () => {
    const side = ["2026-10-01", "2026-11-02", "2026-12-01"].map((d) => dep(d, 200, "TINY 00123 PAYOUT"));
    const found = detectPaycheques([...side, ...["2026-08-21", "2026-09-04", "2026-09-18"].map((d) => adp(d))], "2026-12-20");
    expect(primaryPaycheque(found)).toBeNull();
    expect(found[0]!.label).toBe("ADP Paycheck");
  });
  it("reads paydays late in the month that aren't the last day", () => {
    const rows = ["2026-10-13", "2026-10-28", "2026-11-13", "2026-11-27", "2026-12-11"].map((d) => adp(d));
    expect(steady(rows, "2026-12-20")).toMatchObject({ cadence: "semimonthly", nextDate: "2026-12-24" });
    expect(steady(["2026-09-25", "2026-10-27", "2026-11-27"].map((d) => adp(d)), "2026-12-20")).toMatchObject({ cadence: "monthly", nextDate: "2026-12-24" });
  });
  it("looks past one off-cycle deposit, and counts deposits a day apart once", () => {
    expect(steady(["2026-10-15", "2026-10-29", "2026-11-12", "2026-11-26", "2026-12-02", "2026-12-10"].map((d) => adp(d)))).toMatchObject({ cadence: "biweekly", nextDate: "2026-12-24" });
    expect(steady(["2026-11-12", "2026-11-13", "2026-11-26", "2026-11-27", "2026-12-10", "2026-12-11"].map((d) => adp(d)))).toMatchObject({ cadence: "biweekly" });
  });
  it("follows pay that changed name, or was marked a transfer or not income", () => {
    const old = ["2026-10-02", "2026-10-16", "2026-10-30"].map((d) => adp(d));
    const later = ["2026-11-13", "2026-11-27", "2026-12-11"];
    for (const more of [{ merchantName: "ADP" }, { evidence: "transfer" as const }, { evidence: "other" as const, merchantName: "Acme Payroll" }]) {
      expect(steady([...old, ...later.map((d) => adp(d, more))], "2026-12-20")).toMatchObject({ label: "ADP Paycheck", nextDate: "2026-12-24" });
    }
    // A transfer of about that size from someone else isn't pay.
    expect(steady([...old, ...later.map((d) => adp(d, { merchantName: "Savings", evidence: "transfer" }))], "2026-12-20")).toBeNull();
  });

  it("pays before a holiday, never on or after it", () => {
    const every2 = ["2026-10-23", "2026-11-06", "2026-11-20", "2026-12-04", "2026-12-18"].map((d) => adp(d));
    expect(steady(every2, "2026-12-20")).toMatchObject({ cadence: "biweekly", nextDate: "2026-12-31", countFrom: "2027-01-01" });
    // The next one goes back to the usual Friday.
    expect(steady([...every2, adp("2026-12-31")], "2027-01-02")).toMatchObject({ nextDate: "2027-01-15" });
    // The 28th is Boxing Day observed, after a weekend, after Christmas.
    expect(steady(["2026-10-13", "2026-10-28", "2026-11-13", "2026-11-27", "2026-12-11"].map((d) => adp(d)), "2026-12-20")!.nextDate).toBe("2026-12-24");
  });
  it("goes by what's filed as a paycheque, whatever the payers are called", () => {
    const names = ["ADP Paycheck", "Acme Corp", "Deposit", "ADP Paycheck", "Payroll"];
    const pay = ["2026-10-15", "2026-10-30", "2026-11-13", "2026-11-30", "2026-12-15"].map((d, i) => adp(d, { merchantName: names[i]!, isPay: true }));
    const rent = ["2026-10-01", "2026-11-02", "2026-12-01"].map((d) => ({ ...dep(d, 300000, "TENANT RENT"), merchantName: "Tenant" }));
    const found = detectPaycheques([...pay, ...rent, ...interest], "2026-12-20");
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ cadence: "semimonthly", nextDate: "2026-12-31", confident: true });
  });
});
