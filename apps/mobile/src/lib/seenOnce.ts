import * as SecureStore from "expo-secure-store";

const key = (id: string) => `seen.${id.replace(/[^\w.-]/g, "_")}`;

/**
 * True the first time this phone asks about `id`, false ever after: a hint
 * shown once, an animation played once. If storage fails, say "seen", so a
 * broken keychain never repeats either on every launch.
 */
export async function firstTime(id: string): Promise<boolean> {
  try {
    if (await SecureStore.getItemAsync(key(id))) return false;
    await SecureStore.setItemAsync(key(id), "1");
    return true;
  } catch {
    return false;
  }
}
