import { Platform } from "react-native";
import { getInstallExpiration, scheduleInstallReminders } from "../../modules/install-expiry/src";

/**
 * iOS builds signed with a free Apple ID stop opening 7 days after install
 * (no paid developer account -- see the no-Apple-dev-account note). The
 * native module reads the date off the bundle's provisioning profile; this
 * turns it into the Settings row and the reminders.
 */

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export function installExpiration(): Date | null {
  if (Platform.OS !== "ios") return null;
  try {
    return getInstallExpiration();
  } catch {
    return null;
  }
}

export type ExpiryTone = "ok" | "soon" | "urgent" | "expired";

export function describeExpiry(expires: Date, now = new Date()): { value: string; tone: ExpiryTone } {
  const left = expires.getTime() - now.getTime();
  const date = expires.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  if (left <= 0) return { value: "Expired", tone: "expired" };
  if (left < DAY) {
    const hours = Math.max(1, Math.floor(left / HOUR));
    return { value: `${hours}h left`, tone: "urgent" };
  }
  const days = Math.floor(left / DAY);
  return { value: `${date} · ${days} day${days === 1 ? "" : "s"}`, tone: days <= 2 ? "soon" : "ok" };
}

export function formatExpiryFull(expires: Date): string {
  return expires.toLocaleString("en-US", { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
}

/**
 * Two local reminders: 10am the day before it lapses, and 3 hours before.
 * Rescheduled on every launch, so a fresh install replaces the old dates.
 */
export async function scheduleInstallExpiryReminders(): Promise<void> {
  const expires = installExpiration();
  if (!expires) return;
  const dayBefore = new Date(expires);
  dayBefore.setDate(dayBefore.getDate() - 1);
  dayBefore.setHours(10, 0, 0, 0);
  const time = expires.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  try {
    await scheduleInstallReminders([
      {
        id: "day-before",
        at: dayBefore.getTime(),
        title: "Tally needs re-installing tomorrow",
        body: `This build stops opening tomorrow at ${time}. Re-install it from your Mac before then.`,
      },
      {
        id: "hours-before",
        at: expires.getTime() - 3 * HOUR,
        title: "Tally stops opening in 3 hours",
        body: `Re-install it from your Mac before ${time} to keep using the app.`,
      },
    ]);
  } catch (err) {
    console.warn("Couldn't schedule install-expiry reminders", err);
  }
}
