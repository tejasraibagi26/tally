import { appPathForWebPath } from "@tally/core/appLinks";
import { isCalmLook } from "@/lib/look";
import { calmPath } from "@/lib/useAppRouter";

// Web paths the app knows how to open: email buttons go through the web's
// /open page, which hands off tally://<web path> (no universal links
// without a paid Apple Developer account). Anything else passes through
// to expo-router unchanged.
const WEB_PATH = /^\/(overview|transactions|cards|tags|settings|year-in-review|budgets|accounts|subscriptions|goals|investments|fire|forecast|loans|upcoming|alerts|safe-to-spend)?(?=\/|\?|#|$)/;

export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    const p = path.startsWith("tally://") ? `/${path.slice("tally://".length)}` : path;
    if (!p.startsWith("/") || !WEB_PATH.test(p)) return path;
    const to = appPathForWebPath(p);
    return isCalmLook() ? calmPath(to) : to;
  } catch {
    return path;
  }
}
