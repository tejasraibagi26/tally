import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData, type QueryClient } from "@tanstack/react-query";
import type { RuleMatch } from "@tally/core/rulesEngine";
import { apiGet, apiPatch, apiPost, apiPut, apiDelete } from "@/lib/api";

export interface TransactionSplit {
  categoryId: string;
  amount: number;
  note: string | null;
}

export interface TransactionRow {
  id: string;
  postedDate: string;
  merchantName: string | null;
  name: string;
  isPending: boolean;
  accountId: string;
  accountName?: string | null;
  accountMask?: string | null;
  categoryId: string | null;
  categoryName: string | null;
  categoryColorSlot: number | null;
  categorySource: string | null;
  /** Category kind (expense/income/transfer) -- for refund detection. Absent from older servers. */
  categoryKind?: string | null;
  isTransfer?: boolean;
  /** "shortcut" for Apple Pay shortcut imports. */
  source?: string | null;
  pfcDetailed: string | null;
  amount: number;
  currency: string;
  reviewed: boolean;
  notes: string | null;
  tags: string[] | null;
  excludedFromBudget: boolean;
  locationLabel: string | null;
  plaidTransactionId: string | null;
  isManual: boolean;
  recurringStreamId: string | null;
  /** Split term (3/6/9/12 months) of the stream this charge is spread by; null/absent when it isn't. */
  amortizeMonths?: number | null;
  splits: TransactionSplit[];
  /** Merchant logo (Plaid's, resolved by the server); null/absent shows the first letter. */
  logoUrl?: string | null;
  /** Detail endpoint only: up to 3 categories to offer (current, then this merchant's past picks). */
  suggestions?: { categoryId: string; name: string; colorSlot: number; reason: "history" | "current" }[];
}

export interface TransactionsResponse {
  items: TransactionRow[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
  dateRange: { from: string; to: string; isExplicit: boolean };
  /** Spend (positive cents) and unreviewed count for the whole filtered set; absent from servers before web v1.16. */
  summary?: { spend: number; unreviewed: number };
}

export function useTransaction(id: string | undefined) {
  return useQuery({
    queryKey: ["transaction", id],
    enabled: Boolean(id),
    queryFn: () => apiGet<TransactionRow>(`/api/transactions/${id}`),
  });
}

/** The row as any loaded transactions list has it, for when its own request can't be made. */
export function findListedTransaction(queryClient: QueryClient, id: string | undefined): TransactionRow | undefined {
  for (const [, data] of queryClient.getQueriesData<InfiniteData<TransactionsResponse>>({ queryKey: ["transactions"] })) {
    // ["transactions", "review"] shares the prefix but isn't paged.
    const row = data?.pages?.flatMap((p) => p.items).find((r) => r.id === id);
    if (row) return row;
  }
  return undefined;
}

export function useTransactions(filters: Record<string, string> = {}) {
  return useInfiniteQuery({
    queryKey: ["transactions", filters],
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ ...filters, page: String(pageParam) });
      return apiGet<TransactionsResponse>(`/api/transactions?${params.toString()}`);
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => (lastPage.pagination.page < lastPage.pagination.totalPages ? lastPage.pagination.page + 1 : undefined),
  });
}

export interface TransactionPatch {
  categoryId?: string | null;
  notes?: string | null;
  tags?: string[];
  excluded?: boolean;
  reviewed?: boolean;
  /** Positive cents per line; [] removes a split. */
  splits?: { categoryId: string; amount: number; note?: string | null }[];
  /** With categoryId: creates a rule so this merchant always gets that category. */
  alwaysCategorizeMerchant?: boolean;
}

// PATCH /api/transactions/[id], one field at a time -- the edit sheet saves
// each change as it's made (same contract as web's TransactionDetailPanel).
export function useUpdateTransaction(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (patch: TransactionPatch) => apiPatch<TransactionRow>(`/api/transactions/${id}`, patch),
    onSuccess: (_row, patch) => {
      if (patch.tags) queryClient.invalidateQueries({ queryKey: ["tags"] });
      queryClient.invalidateQueries({ queryKey: ["transaction", id] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    },
  });
}

export interface MerchantRename {
  original: string;
  displayName: string | null;
}

// Matches web's MerchantNameEditor.tsx (GET/PUT /api/transactions/[id]/merchant-name):
// a rename covers every synced transaction from the same original merchant.
export function useMerchantRename(id: string, enabled: boolean) {
  return useQuery({
    queryKey: ["merchant-rename", id],
    queryFn: () => apiGet<MerchantRename>(`/api/transactions/${id}/merchant-name`),
    enabled,
  });
}

export function useSetMerchantRename(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (displayName: string | null) => apiPut<{ original: string; displayName: string; count: number }>(`/api/transactions/${id}/merchant-name`, { displayName }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["merchant-rename", id] });
      queryClient.invalidateQueries({ queryKey: ["transaction"] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    },
  });
}

// Matches web's "Mark as annual subscription" (TransactionDetailPanel.tsx +
// POST /api/transactions/[id]/mark-annual) -- creates/updates a
// recurringStreams row with amortizeMonthly = true for this transaction's
// merchant/account, so its cost gets spread evenly across the months it
// covers (3, 6, 9 or 12 -- the plan's billing term) instead of hitting one
// month all at once.
export function useMarkAnnual(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (months: number) => apiPost<{ stream: { id: string }; generated: number }>(`/api/transactions/${id}/mark-annual`, { months }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transaction", id] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["recurring-streams"] });
    },
  });
}

/** Changes the term of, or stops, the spread a charge belongs to (PATCH /api/recurring-streams/[id]). */
export function useUpdateSpread(transactionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ streamId, body }: { streamId: string; body: { amortizeMonths?: 3 | 6 | 9 | 12; amortizeMonthly?: false } }) =>
      apiPatch<unknown>(`/api/recurring-streams/${streamId}`, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transaction", transactionId] });
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["recurring-streams"] });
    },
  });
}

/** How many past transactions a merchant rule would change (POST /api/rules?preview=1). */
/** How many past transactions a rule would change, for "Always use …" (match from @tally/core/rulesEngine ruleTargetFor). */
export function useRulePreview(match: RuleMatch | null | undefined) {
  return useQuery({
    queryKey: ["rule-preview", match],
    enabled: Boolean(match),
    queryFn: () => apiPost<{ previewCount: number }>("/api/rules?preview=1", { match }),
  });
}

export function useDeleteTransaction(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => apiDelete(`/api/transactions/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    },
  });
}

export interface NewTransaction {
  accountId: string;
  postedDate: string;
  name: string;
  // Cents, always positive -- kind decides the stored sign, matching
  // POST /api/transactions' contract exactly.
  amount: number;
  kind: "expense" | "income";
  categoryId?: string | null;
}

// For a purchase Plaid never saw -- cash, an unlinked account, or just
// something the user wants tracked right away. Mirrors web's
// AddTransactionForm.tsx (same endpoint, same isManual row it creates).
export function useCreateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: NewTransaction) => apiPost<{ transaction: TransactionRow }>("/api/transactions", body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
    },
  });
}

export interface ReviewItem {
  id: string;
  postedDate: string;
  merchantName: string | null;
  name: string;
  amount: number;
  accountName: string;
  categoryId: string | null;
  isPending: boolean;
  suggestions: { categoryId: string; name: string; colorSlot: number; reason: "current" | "history" }[];
}

/** The review queue (GET /api/transactions/review): this month's unreviewed rows with category suggestions. */
export function useReviewQueue(enabled = true) {
  return useQuery({
    queryKey: ["transactions", "review"],
    queryFn: () => apiGet<{ total: number; items: ReviewItem[] }>("/api/transactions/review?scope=month"),
    enabled,
  });
}

/**
 * Reviews one transaction: optionally sets its category (and, with
 * `always`, creates a rule for its merchant), and marks it reviewed.
 * Doesn't invalidate the queue itself -- the review screen walks a loaded
 * list and refreshes when it's done.
 */
export function useReviewTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, categoryId, always }: { id: string; categoryId: string | null; always?: boolean }) =>
      apiPatch(`/api/transactions/${id}`, categoryId ? { categoryId, reviewed: true, alwaysCategorizeMerchant: always || undefined } : { reviewed: true }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["transactions"], predicate: (q) => q.queryKey[1] !== "review" }),
  });
}

export type BulkAction = { type: "setCategory"; categoryId: string } | { type: "markReviewed" } | { type: "exclude"; value: boolean };

/** POST /api/transactions/bulk -- swipe actions on a list row use it with one id. */
export function useBulkTransactions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { ids: string[]; action: BulkAction }) => apiPost<{ ok: true; affected: number }>("/api/transactions/bulk", body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["transactions"] }),
  });
}
