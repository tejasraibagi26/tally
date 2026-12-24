import { MutationCache, QueryClient } from "@tanstack/react-query";
import { NetworkError } from "@/lib/api";
import { onReconnect, reportUnsavedChange } from "@/lib/connectivity";

/** How long an unused query stays in memory, and how old a saved one may be (lib/offlineCache.ts). */
export const CACHE_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;

export const queryClient = new QueryClient({
  mutationCache: new MutationCache({
    // Offline is read-only. Several quick actions (a swipe, a switch) have no
    // error text of their own, so the offline pill says the change was lost.
    onError: (err) => {
      if (err instanceof NetworkError) reportUnsavedChange();
    },
  }),
  defaultOptions: {
    queries: {
      // apiFetch already retried a dropped connection three times.
      retry: (count, err) => !(err instanceof NetworkError) && count < 1,
      staleTime: 30_000,
      // The default (5 minutes) would drop screens from the offline copy
      // soon after leaving them.
      gcTime: CACHE_MAX_AGE_MS,
    },
  },
});

// Back online: refresh what's on screen, and mark the rest to refresh when opened.
onReconnect(() => void queryClient.invalidateQueries());
