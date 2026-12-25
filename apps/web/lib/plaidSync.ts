import { log } from "./log";
import { sql, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { plaidClient, getAccessToken, plaidErrorCode } from "@/lib/plaid";
import { markItemFromPlaidError } from "@/lib/itemStatusFromError";
import { upsertAccountsForItem } from "@/lib/plaidAccounts";
import { dedupeReattached } from "@/lib/reattach";
import { isMockPlaidItemId } from "@/lib/mock/isMock";
import { seedMockTransactionsForItem } from "@/lib/mock/seedTransactions";
import { toPlaidOwnedFields, mergeTransactionUpdate } from "@/lib/transactionSync/mapPlaidTransaction";
import { categorizeTransactions } from "@/lib/categorize";
import { applyMerchantRename, loadMerchantRenames } from "@/lib/merchantRenames";
import { detectTransfersForUser } from "@/lib/transfers";
import { detectRecurringForUser } from "@/lib/recurring";
import { evaluateAfterTransactionSync } from "@/lib/alerts/evaluate";
import { computeAndStoreNetWorthSnapshot } from "@/lib/networth";
import type { Transaction as PlaidTransaction } from "plaid";
import { todayFor } from "@/lib/userTimezone";

export type SyncTrigger = "webhook" | "cron" | "manual" | "initial";

export interface SyncResult {
  added: number;
  modified: number;
  removed: number;
}

/**
 * Runs /transactions/sync to completion for one item and reconciles the
 * result into Postgres, per WORK.md §6.3. Safe to call concurrently across
 * processes (Postgres advisory lock, non-blocking — a second caller skips
 * rather than queueing) and safe to re-run after a crash (the cursor is only
 * advanced after the DB transaction that used it commits).
 */
export async function syncTransactionsForItem(itemId: string, trigger: SyncTrigger): Promise<SyncResult | null> {
  const lockKey = sql`hashtext(${itemId})`;
  const lockRows = await db.execute<{ locked: boolean }>(sql`select pg_try_advisory_lock(${lockKey}) as locked`);
  if (!lockRows[0]?.locked) {
    log.warn(`Sync already in progress for item ${itemId}, skipping`);
    return null;
  }

  const startedAt = new Date();
  try {
    const [item] = await db
      .select()
      .from(schema.plaidItems)
      .where(eq(schema.plaidItems.id, itemId))
      .limit(1);
    if (!item) throw new Error(`Plaid item ${itemId} not found`);
    // Disconnected: access was removed at Plaid, and the history it left is kept as-is.
    if (item.disconnectedAt) return null;

    if (isMockPlaidItemId(item.plaidItemId)) {
      const result = await seedMockTransactionsForItem(itemId);
      await db
        .update(schema.plaidItems)
        .set({ lastSyncedAt: new Date(), status: "healthy" })
        .where(eq(schema.plaidItems.id, itemId));
      await recordSyncRun(itemId, trigger, startedAt, result);
      return result;
    }

    const accessToken = await getAccessToken(itemId);

    // Only on a manual sync (always what runs right after an update-mode
    // Link session, whether that was a plain reauth or the user selected an
    // additional account via account_selection_enabled) — an extra
    // accountsGet call on every webhook/cron-triggered sync isn't worth the
    // Plaid API load just to catch the rare case of an account appearing
    // without the user ever going through update mode. Must run before the
    // transactions loop below: a new account has to exist in `accounts`
    // before reconcileTransactions can attach anything to it, or those
    // transactions get silently skipped (see the "unknown account" branch
    // in reconcileTransactions).
    if (trigger === "manual") {
      try {
        await upsertAccountsForItem(itemId, item.userId, accessToken);
      } catch (err) {
        log.error(`upsertAccountsForItem failed for item ${itemId}`, err);
      }
    }

    const added: PlaidTransaction[] = [];
    const modified: PlaidTransaction[] = [];
    const removed: { transaction_id: string }[] = [];
    // Plaid can hand back next_cursor: "" while its initial historical pull
    // for an item is still in progress — normalize that to undefined so the
    // request omits `cursor` entirely rather than resending a literal empty
    // string, which some APIs treat differently from the field being absent.
    let cursor = item.transactionsCursor || undefined;

    // An account can end up with zero transactions not because it's
    // genuinely empty, but because a prior webhook/cron sync saw its
    // Plaid-reported transactions before the account row existed here (e.g.
    // it was just authorized via update-mode Link's account_selection_enabled,
    // racing the post-Link manual sync) and permanently dropped them — see
    // the "unknown account" skip below. Since /transactions/sync never
    // re-delivers a diff page once the cursor has advanced past it, the only
    // way back is a full historical re-pull. Bounded to manual "Sync now"
    // (user-initiated, infrequent) so this can't turn into a standing cost
    // on every cron/webhook run for accounts that are just legitimately new.
    if (trigger === "manual" && cursor) {
      const emptyAccountRows = await db.execute<{ count: number }>(sql`
        select count(*)::int as count
        from accounts a
        where a.item_id = ${itemId}
          and not exists (select 1 from transactions t where t.account_id = a.id)
      `);
      if ((emptyAccountRows[0]?.count ?? 0) > 0) {
        cursor = undefined;
      }
    }

    let hasMore = true;
    // Last page's value wins — the only one that matters is where things
    // stood once the loop below finished.
    let transactionsUpdateStatus: string | undefined;

    while (hasMore) {
      const res = await plaidClient.transactionsSync({
        access_token: accessToken,
        cursor,
        count: 500,
        options: { include_original_description: true },
      });
      added.push(...res.data.added);
      modified.push(...res.data.modified);
      removed.push(...res.data.removed);
      cursor = res.data.next_cursor || undefined;
      hasMore = res.data.has_more;
      transactionsUpdateStatus = res.data.transactions_update_status;
    }

    const result = await reconcileTransactions(item.userId, itemId, accessToken, added, modified, removed, cursor, transactionsUpdateStatus);

    // A reconnected bank re-sends its history under new ids; fold the overlap
    // into the kept rows' edits before anything categorizes the new ones.
    if (item.reattachedAt && result.added > 0) {
      try {
        const merged = await dedupeReattached(itemId, item.reattachedAt);
        if (merged > 0) log.info(`Merged ${merged} re-synced transactions into kept history for item ${itemId}`);
      } catch (err) {
        log.error(`Merging re-synced history failed for item ${itemId}`, err);
      }
    }

    // Best-effort enrichment: categorization/transfer-pairing failures must
    // never fail the sync itself (the cursor already advanced and the core
    // financial data is correct) — log and let the next sync's rows, or a
    // future rule/manual edit, catch anything missed here.
    try {
      const incomingIds = [...added, ...modified].map((t) => t.transaction_id);
      if (incomingIds.length > 0) {
        const affected = await db
          .select({ id: schema.transactions.id })
          .from(schema.transactions)
          .where(inArray(schema.transactions.plaidTransactionId, incomingIds));
        await categorizeTransactions(item.userId, affected.map((r) => r.id));
      }
      if (result.added > 0 || result.modified > 0) {
        await detectTransfersForUser(item.userId);
      }
      // Every sync, not only one with new rows: whether a bill is due or late also moves with the date.
      await detectRecurringForUser(item.userId);
      // Keeps today's net-worth snapshot live-updated intraday as balances
      // change; once the date rolls over, today's final value becomes a
      // permanent history point rather than being overwritten again.
      await computeAndStoreNetWorthSnapshot(item.userId, await todayFor(item.userId));
    } catch (err) {
      log.error(`Categorization/transfer detection failed for item ${itemId}`, err);
    }

    // Alerts (ALERTS.md §3) run last, on fully categorized and transfer-
    // flagged rows. Like the step above, a failure here never fails the sync.
    try {
      if (result.added > 0 || result.modified > 0) {
        await evaluateAfterTransactionSync(item.userId, added.map((t) => t.transaction_id));
      }
    } catch (err) {
      log.error(`Alert evaluation failed for item ${itemId}`, err);
    }

    await recordSyncRun(itemId, trigger, startedAt, result);
    return result;
  } catch (err) {
    log.error(`Transaction sync failed for item ${itemId} (${plaidErrorCode(err) ?? "unknown error"})`);
    await markItemFromPlaidError(itemId, err);
    await db.insert(schema.syncRuns).values({
      itemId,
      kind: "transactions",
      trigger,
      startedAt,
      finishedAt: new Date(),
      error: err instanceof Error ? err.message : "unknown error",
    });
    throw err;
  } finally {
    await db.execute(sql`select pg_advisory_unlock(${lockKey})`);
  }
}

async function recordSyncRun(itemId: string, trigger: SyncTrigger, startedAt: Date, result: SyncResult) {
  await db.insert(schema.syncRuns).values({
    itemId,
    kind: "transactions",
    trigger,
    startedAt,
    finishedAt: new Date(),
    added: result.added,
    modified: result.modified,
    removed: result.removed,
  });
}

async function reconcileTransactions(
  userId: string,
  itemId: string,
  accessToken: string,
  added: PlaidTransaction[],
  modified: PlaidTransaction[],
  removed: { transaction_id: string }[],
  cursor: string | undefined,
  transactionsUpdateStatus: string | undefined,
): Promise<SyncResult> {
  const incoming = [...added, ...modified];
  if (incoming.length === 0 && removed.length === 0) {
    await db
      .update(schema.plaidItems)
      .set({ transactionsCursor: cursor, transactionsUpdateStatus, lastSyncedAt: new Date(), status: "healthy" })
      .where(eq(schema.plaidItems.id, itemId));
    return { added: 0, modified: 0, removed: 0 };
  }

  // Plaid's own account_id -> our internal accounts.id.
  const plaidAccountIds = [...new Set(incoming.map((t) => t.account_id))];
  let accountRows = plaidAccountIds.length
    ? await db
        .select({ id: schema.accounts.id, plaidAccountId: schema.accounts.plaidAccountId })
        .from(schema.accounts)
        .where(inArray(schema.accounts.plaidAccountId, plaidAccountIds))
    : [];
  let accountIdByPlaidId = new Map(accountRows.map((a) => [a.plaidAccountId, a.id]));

  // Self-heal: a transaction can reference a Plaid account we haven't stored
  // yet — e.g. it was just authorized via update-mode Link's
  // account_selection_enabled, but this sync is a webhook/cron run, which
  // (unlike "manual") never calls upsertAccountsForItem, or a concurrent
  // manual sync lost the advisory-lock race. Fetch the current account list
  // once and retry the mapping instead of permanently dropping the
  // transaction below (the cursor still advances past this page either way,
  // so a missed account here never gets a second chance).
  if (plaidAccountIds.some((id) => !accountIdByPlaidId.has(id))) {
    try {
      await upsertAccountsForItem(itemId, userId, accessToken);
      accountRows = await db
        .select({ id: schema.accounts.id, plaidAccountId: schema.accounts.plaidAccountId })
        .from(schema.accounts)
        .where(inArray(schema.accounts.plaidAccountId, plaidAccountIds));
      accountIdByPlaidId = new Map(accountRows.map((a) => [a.plaidAccountId, a.id]));
    } catch (err) {
      log.error(`upsertAccountsForItem (self-heal) failed for item ${itemId}`, err);
    }
  }

  const incomingIds = incoming.map((t) => t.transaction_id);
  const existingRows = incomingIds.length
    ? await db
        .select({ id: schema.transactions.id, plaidTransactionId: schema.transactions.plaidTransactionId, categorySource: schema.transactions.categorySource })
        .from(schema.transactions)
        .where(inArray(schema.transactions.plaidTransactionId, incomingIds))
    : [];
  const existingByPlaidId = new Map(existingRows.map((r) => [r.plaidTransactionId, r]));

  const renames = await loadMerchantRenames(userId);
  let addedCount = 0;
  let modifiedCount = 0;

  await db.transaction(async (tx) => {
    for (const t of incoming) {
      const accountId = accountIdByPlaidId.get(t.account_id);
      if (!accountId) {
        log.warn(`Skipping transaction ${t.transaction_id}: unknown account ${t.account_id}`);
        continue;
      }
      const existing = existingByPlaidId.get(t.transaction_id);
      const values = mergeTransactionUpdate(existing, toPlaidOwnedFields(t));
      values.merchantName = applyMerchantRename(renames, values.merchantName, values.name);

      if (!existing) {
        // On conflict, update instead: the row can appear between the lookup
        // above and here -- a concurrent sync of the same item (the session
        // advisory lock doesn't hold through the transaction pooler), or the
        // same id twice in this batch (added on one page, modified on a later
        // one). A plain insert failed the whole page on the unique key.
        const inserted = await tx
          .insert(schema.transactions)
          .values({
            userId,
            accountId,
            ...values,
            categoryId: values.categoryId ?? null,
            categorySource: values.categorySource ?? "plaid",
            tags: values.tags ?? [],
            excludedFromBudget: values.excludedFromBudget ?? false,
          })
          .onConflictDoNothing({ target: schema.transactions.plaidTransactionId })
          .returning({ id: schema.transactions.id });
        if (inserted.length > 0) {
          addedCount++;
          existingByPlaidId.set(t.transaction_id, { id: inserted[0]!.id, plaidTransactionId: t.transaction_id, categorySource: values.categorySource ?? "plaid" });
          continue;
        }
        const [row] = await tx
          .select({ id: schema.transactions.id, categorySource: schema.transactions.categorySource })
          .from(schema.transactions)
          .where(eq(schema.transactions.plaidTransactionId, t.transaction_id))
          .limit(1);
        if (!row) continue;
        const update = mergeTransactionUpdate(row, toPlaidOwnedFields(t));
        update.merchantName = applyMerchantRename(renames, update.merchantName, update.name);
        await tx.update(schema.transactions).set({ ...update, updatedAt: new Date() }).where(eq(schema.transactions.id, row.id));
        modifiedCount++;
      } else {
        await tx.update(schema.transactions).set({ ...values, updatedAt: new Date() }).where(eq(schema.transactions.id, existing.id));
        modifiedCount++;
      }
    }

    // Pending -> posted reconciliation: a newly-added/modified row that
    // carries pending_transaction_id points at the old pending row. Carry
    // its user-owned fields forward, then remove the superseded pending row.
    for (const t of incoming) {
      if (!t.pending_transaction_id) continue;
      const [oldPending] = await tx
        .select()
        .from(schema.transactions)
        .where(eq(schema.transactions.plaidTransactionId, t.pending_transaction_id))
        .limit(1);
      if (!oldPending) continue;

      if (oldPending.categorySource === "manual" || oldPending.categorySource === "rule") {
        await tx
          .update(schema.transactions)
          .set({
            categoryId: oldPending.categoryId,
            categorySource: oldPending.categorySource,
          })
          .where(eq(schema.transactions.plaidTransactionId, t.transaction_id));
      }
      await tx
        .update(schema.transactions)
        .set({ notes: oldPending.notes, tags: oldPending.tags, excludedFromBudget: oldPending.excludedFromBudget })
        .where(eq(schema.transactions.plaidTransactionId, t.transaction_id));

      await tx.delete(schema.transactions).where(eq(schema.transactions.id, oldPending.id));
    }

    if (removed.length > 0) {
      await tx.delete(schema.transactions).where(
        inArray(
          schema.transactions.plaidTransactionId,
          removed.map((r) => r.transaction_id),
        ),
      );
    }

    // Cursor only advances once everything above has committed — a crash
    // before this line means the next run replays the same page instead of
    // silently skipping it.
    await tx
      .update(schema.plaidItems)
      .set({ transactionsCursor: cursor, transactionsUpdateStatus, lastSyncedAt: new Date(), status: "healthy" })
      .where(eq(schema.plaidItems.id, itemId));
  });

  return { added: addedCount, modified: modifiedCount, removed: removed.length };
}
