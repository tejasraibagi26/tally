/**
 * The calm look: a pilot, off unless this
 * browser turned it on in Settings → Display. It has its own themes
 * (app/calm.css), home, Spending and Plan pages, and menu (components/calm).
 *
 * Kept in a cookie rather than on the user, so trying it needs no migration
 * and the server knows before first paint. Everything that reads it calls
 * calmLook() in lib/lookServer.ts.
 */
export const LOOK_COOKIE = "tally-look";
export const CALM = "calm";

const YEAR_SECONDS = 60 * 60 * 24 * 365;

/** The document.cookie string that turns the calm look on, or clears it. */
export function lookCookie(on: boolean, secure: boolean): string {
  return `${LOOK_COOKIE}=${on ? CALM : ""}; Path=/; Max-Age=${on ? YEAR_SECONDS : 0}; SameSite=Lax${secure ? "; Secure" : ""}`;
}
