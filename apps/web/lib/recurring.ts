import { and, eq, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { detectRecurringStreams, normalizeMerchantKey, settleStreams, type RecurringCandidate } from "@tally/core/recurringDetection";
import { excludeAmortizedRealCharges, generateDueManualBillPaymentsForAllStreams } from "@/lib/recurringBillGeneration";
import { todayFor } from "@/lib/userTimezone";

/**
 * Re-runs recurring detection (§7.5) over the user's full non-transfer
 * history; a pending charge can mark a bill paid but never starts one. Cheap enough to run after every sync at
 * this app's scale (hundreds–thousands of transactions); a previously
 * detected stream naturally transitions active → at_risk → cancelled on
 * later runs since its transactions remain in the candidate set. A stream
 * the user removed from Subscriptions stays dismissed — see the upsert's
 * `where` below.
 */
export async function detectRecurringForUser(userId: string): Promise<void> {
  const rows = await db
    .select({
      id: schema.transactions.id,
      accountId: schema.transactions.accountId,
      categoryId: schema.transactions.categoryId,
      merchantName: schema.transactions.merchantName,
      name: schema.transactions.name,
      amount: schema.transactions.amount,
      postedDate: schema.transactions.postedDate,
      authorizedDate: schema.transactions.authorizedDate,
      isPending: schema.transactions.isPending,
    })
    .from(schema.transactions)
    .where(and(eq(schema.transactions.userId, userId), eq(schema.transactions.isTransfer, false)));

  const candidates: RecurringCandidate[] = rows.map((r) => ({
    id: r.id,
    accountId: r.accountId,
    categoryId: r.categoryId,
    merchantKey: normalizeMerchantKey(r.merchantName ?? r.name),
    description: r.merchantName ?? r.name,
    amount: r.amount,
    postedDate: r.postedDate,
    billedDate: r.authorizedDate,
    pending: r.isPending,
  }));

  const today = await todayFor(userId);
  const streams = settleStreams(detectRecurringStreams(candidates, today), candidates, today);

  for (const s of streams) {
    const values = {
      userId,
      merchantKey: s.merchantKey,
      description: s.description,
      accountId: s.accountId,
      categoryId: s.categoryId,
      averageAmount: s.averageAmount,
      frequency: s.frequency,
      lastDate: s.lastDate,
      predictedNextDate: s.predictedNextDate,
      status: s.status,
      confidence: s.confidence.toFixed(3),
      transactionIds: s.transactionIds,
    };
    await db
      .insert(schema.recurringStreams)
      .values(values)
      .onConflictDoUpdate({
        target: [schema.recurringStreams.userId, schema.recurringStreams.merchantKey, schema.recurringStreams.accountId],
        set: values,
        // Never resurrect a stream the user dismissed via RemoveBillButton —
        // without this, the same merchant/account clustering the same way on
        // a later run would silently flip it back to visible.
        where: isNull(schema.recurringStreams.dismissedAt),
      });
  }

  // For any stream the user has confirmed as amortizeMonthly (whether via
  // "mark as annual" or — in a later run — because detection re-found it):
  // keep its real Plaid charge excluded from budget spend, and (re)generate
  // this cycle's per-month synthetic installments. No-op for every other stream.
  await excludeAmortizedRealCharges(userId);
  await generateDueManualBillPaymentsForAllStreams(userId);
}
