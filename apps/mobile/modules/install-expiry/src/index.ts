import { requireOptionalNativeModule } from "expo";

type Reminder = { id: string; at: number; title: string; body: string };

interface InstallExpiryNative {
  getExpirationDate(): number | null;
  scheduleReminders(reminders: Reminder[]): Promise<boolean>;
}

// Optional: iOS only, and an OTA update can land on a binary built before
// the module existed. Missing means "no expiry to show".
const native = requireOptionalNativeModule<InstallExpiryNative>("InstallExpiry");

/** When this install's signing profile lapses (iOS sideloaded builds only), else null. */
export function getInstallExpiration(): Date | null {
  const ms = native?.getExpirationDate() ?? null;
  return ms == null ? null : new Date(ms);
}

/** Replaces any earlier expiry reminders with these. Resolves false if notifications are off. */
export async function scheduleInstallReminders(reminders: Reminder[]): Promise<boolean> {
  if (!native) return false;
  return native.scheduleReminders(reminders);
}
