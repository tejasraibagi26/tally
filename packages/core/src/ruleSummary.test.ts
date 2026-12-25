import { describe, expect, it } from "vitest";
import { summarizeActions, summarizeMatch } from "./ruleSummary";

describe("rule summaries", () => {
  it("names the account and formats amounts, ranges included", () => {
    expect(summarizeMatch({ field: "account", op: "equals", value: "a1" }, { accountName: () => "Chequing" })).toBe("When account is Chequing");
    expect(summarizeMatch({ field: "amount", op: "gte", value: 12000 })).toBe("When amount ≥ $120.00");
    expect(summarizeMatch({ field: "amount", op: "between", value: [1000, 2500] })).toBe("When amount is between $10.00 and $25.00");
    expect(summarizeMatch({ field: "merchant", op: "equals", value: "Loblaws" })).toBe('When merchant is "Loblaws"');
  });
  it("lists what a rule does", () => {
    expect(summarizeActions({ setCategoryId: "c", addTag: "trip" }, () => "Groceries")).toBe('set category to Groceries, add tag "trip"');
    expect(summarizeActions({})).toBe("no actions");
  });
});
