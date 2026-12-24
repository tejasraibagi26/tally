import { describe, it, expect } from "vitest";
import { normalizeTag, resolveTag, suggestTags, summarizeTag, type TaggedRow } from "./tagView";

let n = 0;
function row(date: string, amount: number, category = "Hotels", overrides: Partial<TaggedRow> = {}): TaggedRow {
  return { id: `t${n++}`, name: category, logoUrl: null, date, amount, isTransfer: false, categoryId: category.toLowerCase(), categoryName: category, colorSlot: 1, categoryKind: "expense", ...overrides };
}

describe("summarizeTag", () => {
  const rows = [
    row("2026-10-03", -120000, "Flights"),
    row("2026-10-04", -60000, "Hotels"),
    row("2026-10-05", -4500, "Dining"),
    row("2026-10-05", -3500, "Dining"),
    row("2026-10-14", 15000, "Hotels"), // refund
    row("2026-10-06", -50000, "Transfer", { isTransfer: true }),
  ];

  it("nets refunds and leaves transfers out", () => {
    const s = summarizeTag("Japan 2026", rows);
    expect(s.spend).toBe(120000 + 60000 + 4500 + 3500 - 15000);
    expect(s.count).toBe(5);
  });

  it("spans first to last day and gives a per-day cost", () => {
    const s = summarizeTag("Japan 2026", rows);
    expect(s).toMatchObject({ firstDate: "2026-10-03", lastDate: "2026-10-14", days: 12 });
    expect(s.perDay).toBe(Math.round(s.spend / 12));
  });

  it("breaks spend down by category, biggest first", () => {
    const s = summarizeTag("Japan 2026", rows);
    expect(s.byCategory.map((c) => c.label)).toEqual(["Flights", "Hotels", "Dining"]);
    expect(s.byCategory[1]!.total).toBe(45000);
  });

  it("lists transactions biggest cost first, refunds last, transfers left out", () => {
    const s = summarizeTag("Japan 2026", rows);
    expect(s.byTransaction.map((t) => t.amount)).toEqual([-120000, -60000, -4500, -3500, 15000]);
    expect(-s.byTransaction.reduce((sum, t) => sum + t.amount, 0)).toBe(s.spend);
  });

  it("sums spend per day", () => {
    expect(summarizeTag("Japan 2026", rows).byDay.find((d) => d.date === "2026-10-05")?.total).toBe(8000);
  });

  it("counts a tagged reimbursement as income, not negative spend", () => {
    const s = summarizeTag("Work trip", [row("2026-10-03", -50000), row("2026-10-20", 50000, "Reimbursement", { categoryKind: "income" })]);
    expect(s).toMatchObject({ spend: 50000, income: 50000 });
  });

  it("has no per-day cost for a single day", () => {
    expect(summarizeTag("Dinner", [row("2026-10-03", -9000)]).perDay).toBeNull();
  });
});

describe("normalizeTag", () => {
  it("trims, collapses spaces and caps the length", () => {
    expect(normalizeTag("  Japan   2026 ")).toBe("Japan 2026");
    expect(normalizeTag("x".repeat(50))).toHaveLength(40);
  });
});

describe("suggestTags", () => {
  const known = ["Japan 2026", "Wedding", "New Japan flat", "Work"];

  it("offers unused tags in the order given, up to the limit", () => {
    expect(suggestTags(known, ["wedding"])).toEqual(["Japan 2026", "New Japan flat", "Work"]);
    expect(suggestTags(known, [], "", 2)).toEqual(["Japan 2026", "Wedding"]);
  });

  it("narrows as you type, tags that start with the text first", () => {
    expect(suggestTags(known, [], "w")).toEqual(["Wedding", "Work", "New Japan flat"]);
    expect(suggestTags(known, [], "zzz")).toEqual([]);
  });
});

describe("resolveTag", () => {
  it("reuses an existing tag's spelling and tidies a new one", () => {
    expect(resolveTag(" japan  2026 ", ["Japan 2026"])).toBe("Japan 2026");
    expect(resolveTag(" Cabin  trip ", ["Japan 2026"])).toBe("Cabin trip");
    expect(resolveTag("  ", ["Japan 2026"])).toBe("");
  });
});
