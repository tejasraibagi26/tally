import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { RuleActions, RuleMatch } from "@tally/core/rulesEngine";
import { apiDelete, apiGet, apiPatch } from "@/lib/api";

export interface Rule {
  id: string;
  priority: number;
  enabled: boolean;
  match: RuleMatch;
  actions: RuleActions;
}

/** GET /api/rules, in the order they run. */
export function useRules() {
  return useQuery({ queryKey: ["rules"], queryFn: () => apiGet<{ rules: Rule[] }>("/api/rules") });
}

export function useUpdateRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string; enabled?: boolean; actions?: RuleActions; applyToExisting?: boolean }) => apiPatch<{ rule: Rule }>(`/api/rules/${id}`, body),
    onSuccess: (_d, v) => {
      queryClient.invalidateQueries({ queryKey: ["rules"] });
      if (v.applyToExisting) for (const key of ["transactions", "overview", "budgets", "category-breakdown"]) queryClient.invalidateQueries({ queryKey: [key] });
    },
  });
}

export function useDeleteRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiDelete<{ ok: true }>(`/api/rules/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["rules"] }),
  });
}
