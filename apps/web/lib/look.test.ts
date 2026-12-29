import { describe, it, expect } from "vitest";
import { lookCookie } from "./look";

describe("lookCookie", () => {
  it("turns the calm look on for a year", () => {
    expect(lookCookie(true, true)).toBe("tally-look=calm; Path=/; Max-Age=31536000; SameSite=Lax; Secure");
  });

  it("clears the cookie when turned off", () => {
    expect(lookCookie(false, false)).toBe("tally-look=; Path=/; Max-Age=0; SameSite=Lax");
  });
});
