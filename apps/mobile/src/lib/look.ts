import { useSyncExternalStore } from "react";
import * as SecureStore from "expo-secure-store";

/**
 * The goal-first look (web's "Try the new look", mobile v2.36.0): off unless
 * someone turns it on in Settings, and kept on this phone. Read synchronously
 * at import, so the first frame already has the right theme and tabs.
 */
const KEY = "tally.look";

function stored(): boolean {
  try {
    return SecureStore.getItem(KEY) === "calm";
  } catch {
    // Unreadable keychain (e.g. before first unlock).
    return false;
  }
}

let calm = stored();
const listeners = new Set<() => void>();

export const isCalmLook = () => calm;

export function setCalmLook(on: boolean): void {
  calm = on;
  listeners.forEach((l) => l());
  void (on ? SecureStore.setItemAsync(KEY, "calm") : SecureStore.deleteItemAsync(KEY)).catch(() => {});
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useCalmLook(): boolean {
  return useSyncExternalStore(subscribe, isCalmLook);
}
