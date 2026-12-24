import { AppState } from "react-native";
import { File, Paths } from "expo-file-system";
import type { InfiniteData, QueryKey } from "@tanstack/react-query";
import { CACHE_MAX_AGE_MS, queryClient } from "@/lib/queryClient";

/**
 * The last data each screen loaded, kept in a file so the app opens with it
 * when there's no connection (mobile v2.31.0). Reading only: changes still
 * need the server.
 *
 * The file sits in the app's private cache folder, which phone backups
 * (iCloud, Google) skip, and it's deleted on sign-out. The phone may clear
 * that folder when storage is short; the cost is one load with a connection.
 *
 * SCHEMA: bump it when a response changes in a way this app's screens can't
 * read from an older copy. Added optional fields don't need it -- screens
 * already handle servers older than the app.
 */
const SCHEMA = 1;
const FILE_NAME = "tally-offline.json";
const SAVE_DELAY_MS = 2000;
const MAX_QUERIES = 150;
// Long scrolls load many pages; keep the newest few.
const MAX_PAGES = 3;
// Not worth keeping: token management, and a count that's stale at once.
const SKIP = new Set(["apiTokens", "rule-preview"]);

interface SavedQuery {
  key: QueryKey;
  data: unknown;
  updatedAt: number;
}

let active = false;
let restored = false;
let timer: ReturnType<typeof setTimeout> | null = null;

function isInfinite(data: unknown): data is InfiniteData<unknown> {
  return typeof data === "object" && data !== null && Array.isArray((data as InfiniteData<unknown>).pages) && Array.isArray((data as InfiniteData<unknown>).pageParams);
}

function save(): void {
  if (timer) clearTimeout(timer);
  timer = null;
  if (!active) return;
  const oldest = Date.now() - CACHE_MAX_AGE_MS;
  // On data, not status: a failed refresh offline leaves the query in
  // "error" with its last good data, which is exactly what to keep.
  const queries: SavedQuery[] = queryClient
    .getQueryCache()
    .getAll()
    .filter((q) => q.state.data !== undefined && q.state.dataUpdatedAt > oldest && !SKIP.has(String(q.queryKey[0])))
    .sort((a, b) => b.state.dataUpdatedAt - a.state.dataUpdatedAt)
    .slice(0, MAX_QUERIES)
    .map((q) => {
      const data = q.state.data;
      return {
        key: q.queryKey,
        data: isInfinite(data) ? { pages: data.pages.slice(0, MAX_PAGES), pageParams: data.pageParams.slice(0, MAX_PAGES) } : data,
        updatedAt: q.state.dataUpdatedAt,
      };
    });
  try {
    const file = new File(Paths.cache, FILE_NAME);
    file.create({ overwrite: true });
    file.write(JSON.stringify({ schema: SCHEMA, queries }));
  } catch (err) {
    console.warn("Couldn't save the offline copy", err);
  }
}

queryClient.getQueryCache().subscribe((event) => {
  if (!active || timer || event.type !== "updated" || event.action.type !== "success") return;
  timer = setTimeout(save, SAVE_DELAY_MS);
});

AppState.addEventListener("change", (next) => {
  // The phone may end the app in the background without another chance to save.
  if (next === "background" && timer) save();
});

/** Signed in: load the saved copy (before any screen mounts) and keep it current from here. */
export async function startOfflineCache(): Promise<void> {
  try {
    const file = new File(Paths.cache, FILE_NAME);
    if (file.exists) {
      const saved = JSON.parse(await file.text()) as { schema: number; queries: SavedQuery[] };
      if (saved.schema === SCHEMA) {
        const oldest = Date.now() - CACHE_MAX_AGE_MS;
        for (const q of saved.queries) {
          if (q.updatedAt > oldest) queryClient.setQueryData(q.key, q.data, { updatedAt: q.updatedAt });
        }
        // Something to show, never a reason to skip the refresh.
        await queryClient.invalidateQueries({ refetchType: "none" });
        restored = saved.queries.length > 0;
      }
    }
  } catch (err) {
    // A half-written file: start without it, and the next save replaces it.
    console.warn("Couldn't read the offline copy", err);
  }
  active = true;
}

/** Signed out: nothing of the account stays, in memory or on the phone. */
export function clearOfflineCache(): void {
  active = false;
  restored = false;
  if (timer) clearTimeout(timer);
  timer = null;
  queryClient.clear();
  try {
    const file = new File(Paths.cache, FILE_NAME);
    if (file.exists) file.delete();
  } catch (err) {
    console.warn("Couldn't delete the offline copy", err);
  }
}

/** Whether this launch opened with saved data. */
export function hasRestoredData(): boolean {
  return restored;
}
