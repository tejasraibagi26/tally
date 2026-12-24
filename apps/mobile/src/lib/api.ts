// Fetch wrapper for every call into the Tally API. Injects the bearer
// access token from memory (set by AuthContext on login/refresh so we're
// not hitting SecureStore on every request), and on a 401 attempts exactly
// one silent refresh-and-retry before giving up -- see AuthContext.tsx for
// what happens when that refresh itself fails (session is cleared, user is
// routed back to login).

import { Platform } from "react-native";
import { APP_VERSION, BUILD_SHA } from "@/lib/version";
import { isOffline, reportReached, reportUnreachable } from "@/lib/connectivity";

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "https://tally.useuplift.live";

let inMemoryAccessToken: string | null = null;
let refreshHandler: (() => Promise<string | null>) | null = null;
let onSessionExpired: (() => void) | null = null;

/** Called by AuthContext whenever the access token changes (login, refresh, logout). */
export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token;
}

/** Called once by AuthContext on mount. Must resolve to a new access token, or null if refresh failed. */
export function registerRefreshHandler(fn: () => Promise<string | null>): void {
  refreshHandler = fn;
}

/** Called once by AuthContext on mount. Invoked when a refresh attempt fails -- i.e. the session is truly over. */
export function registerSessionExpiredHandler(fn: () => void): void {
  onSessionExpired = fn;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    /** A machine code the server sent alongside the error (e.g. Plaid's error_code from /api/plaid/exchange). */
    public code: string | null = null,
  ) {
    super(message);
  }
}

// Distinct from ApiError (a real HTTP response the server sent back):
// this is thrown when fetch() itself never got a response at all -- no
// connectivity, DNS failure, a dropped connection mid-request. Callers
// (e.g. login.tsx) can show "check your connection" instead of a generic
// error, since this specifically isn't the server's fault.
export class NetworkError extends Error {}

// Who's calling, for the server's logs (apps/web/lib/log.ts): marks the
// request as the app's and says which version, build, OTA update, OS and
// device sent it. Read once; the native modules are guarded so a build
// without them still sends the rest.
function clientHeaders(): Record<string, string> {
  const h: Record<string, string> = {
    "x-tally-client": "mobile",
    "x-tally-app-version": APP_VERSION,
    "x-tally-build": BUILD_SHA,
    "x-tally-platform": Platform.OS,
    "x-tally-os-version": String(Platform.Version),
  };
  try {
    h["x-tally-timezone"] = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {}
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Updates = require("expo-updates") as typeof import("expo-updates");
    if (Updates.updateId) h["x-tally-update-id"] = Updates.updateId;
  } catch {}
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Device = require("expo-device") as typeof import("expo-device");
    if (Device.modelName) h["x-tally-device"] = Device.modelName;
  } catch {}
  return h;
}
let cachedClientHeaders: Record<string, string> | null = null;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Automatic retries after a flaky connection's first failure -- confirmed
// live (production logs showed zero requests ever arriving for a "login
// failed" report on a weak/roaming connection) that a bare fetch() with no
// retry turns a one-off network hiccup into a dead end. Every OTA update
// only takes effect on the next full app restart, and a cold start right
// after reopening the app is exactly the worst moment for a first network
// call: all in-memory state is gone and the OS's network stack/DNS
// resolver hasn't necessarily settled yet, especially on a weak/roaming
// connection -- one retry at 800ms wasn't enough margin for that specific
// window. Three attempts with backoff (500ms/1500ms) covers it without
// making a genuinely offline device hang for too long. Only retries the
// network-layer failure itself, not HTTP error responses (a real 401/500
// is not retried here).
async function rawFetch(path: string, options: RequestInit, accessToken: string | null): Promise<Response> {
  const headers = new Headers(options.headers);
  for (const [k, v] of Object.entries((cachedClientHeaders ??= clientHeaders()))) headers.set(k, v);
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  // Already known to be offline: fail at once, checkConnection() finds the way back.
  const backoffMs = isOffline() ? [] : [500, 1500];
  const startedAt = Date.now();
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(`${API_URL}${path}`, { ...options, headers });
      reportReached();
      return res;
    } catch {
      if (attempt >= backoffMs.length) {
        reportUnreachable(startedAt);
        throw new NetworkError("Couldn't reach the server. Check your connection and try again.");
      }
      await delay(backoffMs[attempt]!);
    }
  }
}

const CHECK_TIMEOUT_MS = 8000;

/**
 * While offline: is the server back? Any answer counts (this one is a 401,
 * it sends no token), and lib/connectivity takes it from there.
 */
export async function checkConnection(): Promise<void> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), CHECK_TIMEOUT_MS);
  try {
    await fetch(`${API_URL}/api/config`, { headers: (cachedClientHeaders ??= clientHeaders()), signal: abort.signal });
    reportReached();
  } catch {
    // Still offline.
  } finally {
    clearTimeout(timer);
  }
}

// Shared by every concurrent 401 so a burst of requests (e.g. Overview's
// several parallel queries all firing after the access token expired)
// triggers exactly one refresh call instead of one per request -- with
// refresh-token rotation on the server, a second concurrent call reusing
// the same stored refresh token would just fail once the first has already
// rotated it out.
let inFlightRefresh: Promise<string | null> | null = null;

// The auth endpoints answer 401 for a wrong password or a dead refresh
// token -- that IS the answer, not an expired access token to refresh
// around. Retrying through refreshOnce() from inside the refresh call
// itself also awaited its own in-flight promise forever, so a revoked
// session (password changed, signed out elsewhere) hung on Overview
// instead of reaching the login screen.
function retriesOn401(path: string): boolean {
  return !path.startsWith("/api/auth/");
}

function refreshOnce(): Promise<string | null> {
  if (!refreshHandler) return Promise.resolve(null);
  if (!inFlightRefresh) {
    inFlightRefresh = refreshHandler().finally(() => {
      inFlightRefresh = null;
    });
  }
  return inFlightRefresh;
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  let res = await rawFetch(path, options, inMemoryAccessToken);

  if (res.status === 401 && refreshHandler && retriesOn401(path)) {
    const newToken = await refreshOnce();
    if (newToken) {
      res = await rawFetch(path, options, newToken);
    } else {
      onSessionExpired?.();
      throw new ApiError(401, "Session expired");
    }
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new ApiError(res.status, body.error ?? res.statusText, body.code ?? null);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export function apiGet<T>(path: string): Promise<T> {
  return apiFetch<T>(path, { method: "GET" });
}

// Same auth/retry/refresh handling as apiFetch, but for an endpoint that
// returns a raw body instead of JSON -- currently just /api/export (CSV/JSON
// file content with a Content-Disposition header meant for a browser
// download, not a JSON API response).
export async function apiGetText(path: string): Promise<string> {
  let res = await rawFetch(path, { method: "GET" }, inMemoryAccessToken);

  if (res.status === 401 && refreshHandler && retriesOn401(path)) {
    const newToken = await refreshOnce();
    if (newToken) {
      res = await rawFetch(path, { method: "GET" }, newToken);
    } else {
      onSessionExpired?.();
      throw new ApiError(401, "Session expired");
    }
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new ApiError(res.status, body.error ?? res.statusText, body.code ?? null);
  }

  return res.text();
}

export function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return apiFetch<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined });
}

export function apiPatch<T>(path: string, body?: unknown): Promise<T> {
  return apiFetch<T>(path, { method: "PATCH", body: body ? JSON.stringify(body) : undefined });
}

export function apiPut<T>(path: string, body?: unknown): Promise<T> {
  return apiFetch<T>(path, { method: "PUT", body: body ? JSON.stringify(body) : undefined });
}

export function apiDelete<T>(path: string): Promise<T> {
  return apiFetch<T>(path, { method: "DELETE" });
}
