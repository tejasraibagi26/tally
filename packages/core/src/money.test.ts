import { describe, expect, it } from "vitest";
import { formatWholeDollars } from "./money";

describe("formatWholeDollars", () => {
  it("rounds to the nearest dollar instead of cutting the cents off", () => {
    expect(formatWholeDollars(256797)).toBe("$2,568");
    expect(formatWholeDollars(38149667)).toBe("$381,497");
    expect(formatWholeDollars(55238)).toBe("$552");
    expect(formatWholeDollars(-12)).toBe("$0");
  });
  it("leaves a masked amount alone", () => {
    expect(formatWholeDollars(256797, () => "••••")).toBe("••••");
  });
});
