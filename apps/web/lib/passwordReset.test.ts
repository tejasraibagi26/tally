import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emailChangeToken } from "./emailChange";
import { passwordResetToken, verifyPasswordResetToken } from "./passwordReset";

describe("password reset tokens", () => {
  beforeEach(() => {
    vi.stubEnv("AUTH_SECRET", "test-secret");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it("round-trips the user and the session version it's good for", async () => {
    expect(await verifyPasswordResetToken(await passwordResetToken("u1", 3))).toEqual({ userId: "u1", sessionVersion: 3 });
  });
  it("rejects another secret, junk, and another kind of link", async () => {
    const token = await passwordResetToken("u1", 0);
    expect(await verifyPasswordResetToken(await emailChangeToken("u1", "a@example.com", "b@example.com"))).toBeNull();
    expect(await verifyPasswordResetToken("nope")).toBeNull();
    vi.stubEnv("AUTH_SECRET", "other-secret");
    expect(await verifyPasswordResetToken(token)).toBeNull();
  });
  it("expires after half an hour", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-01T00:00:00Z"));
    const token = await passwordResetToken("u1", 0);
    vi.setSystemTime(new Date("2026-11-01T00:30:30Z"));
    expect(await verifyPasswordResetToken(token)).toBeNull();
  });
});
