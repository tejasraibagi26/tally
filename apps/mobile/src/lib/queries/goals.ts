import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api";
import type { Cut, GoalProjection } from "@tally/core/goalMath";

/** GET /api/goals (apps/web/lib/goals.ts): the year-end goal, or { goal: null }. */
export interface GoalSummary {
  goal: { id: string; targetCents: number; startCents: number; startDate: string; deadline: string } | null;
  projection?: GoalProjection;
  cuts?: Cut[];
  /** The one-time announcement was dismissed (POST /api/goals/intro). Absent from older servers. */
  introSeen?: boolean;
  /** The day net worth last climbed to the target; stays through a later dip. Absent from older servers, like all below. */
  reachedOn?: string | null;
  /** Next year's goal, once set. */
  next?: GoalSummary["goal"];
  /** The year "Set your ... goal" is for; null when the server can't keep two goals yet. */
  nextYear?: number | null;
  suggestedNextCents?: number | null;
  /** "Not now" was pressed on this reached goal (POST /api/goals/skip). */
  skipped?: boolean;
  /** With no goal: a target a little past where the current pace lands. */
  suggested?: { targetCents: number; deadline: string } | null;
}

export function useGoal(enabled = true) {
  return useQuery({
    queryKey: ["goal"],
    queryFn: () => apiGet<GoalSummary>("/api/goals"),
    enabled,
  });
}

export function useSaveGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { targetCents: number; deadline?: string; /** Next year's goal, beside this one. */ next?: boolean }) => apiPut<GoalSummary>("/api/goals", input),
    // Setting one also counts as seeing the announcement (the server records it).
    onSuccess: (data) => queryClient.setQueryData(["goal"], { ...data, introSeen: true }),
  });
}

/** "Not now" on a reached goal: hides its buttons right away, here and on web; back if it couldn't be saved. */
export function useSkipReachedGoal() {
  const queryClient = useQueryClient();
  const set = (skipped: boolean) => queryClient.setQueryData<GoalSummary>(["goal"], (g) => g && { ...g, skipped });
  return useMutation({
    mutationFn: () => apiPost<{ ok: true }>("/api/goals/skip", {}),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: ["goal"] });
      set(true);
    },
    onError: () => set(false),
  });
}

export function useRemoveGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiDelete<{ ok: true }>("/api/goals"),
    onSuccess: () => queryClient.setQueryData(["goal"], { goal: null, introSeen: true }),
  });
}
