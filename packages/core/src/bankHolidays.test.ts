import { describe, expect, it } from "vitest";
import { businessDayOnOrBefore, isBankHoliday } from "./bankHolidays";

describe("bank holidays", () => {
  it("knows the moving and observed days", () => {
    for (const d of ["2026-01-01", "2026-04-03", "2026-05-18", "2026-07-01", "2026-09-07", "2026-09-30", "2026-10-12", "2026-11-11", "2026-12-25", "2026-12-28", "2027-01-01", "2027-03-26", "2027-05-24", "2027-12-27", "2027-12-28"]) {
      expect(isBankHoliday(d), d).toBe(true);
    }
    for (const d of ["2026-12-24", "2026-12-29", "2026-05-25", "2027-01-04"]) expect(isBankHoliday(d), d).toBe(false);
  });
  it("moves a payday to the business day before, never after", () => {
    expect(businessDayOnOrBefore("2027-01-01")).toBe("2026-12-31");
    expect(businessDayOnOrBefore("2026-12-25")).toBe("2026-12-24");
    expect(businessDayOnOrBefore("2026-12-28")).toBe("2026-12-24"); // Boxing Day observed, the weekend, Christmas
    expect(businessDayOnOrBefore("2026-04-05")).toBe("2026-04-02");
    expect(businessDayOnOrBefore("2026-12-15")).toBe("2026-12-15");
  });
});
