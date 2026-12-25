import { and, eq, gt, gte, isNull, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { liveAccount } from "@/lib/liveAccounts";
import { creditCardsForUser, viewForCard } from "@/lib/liabilities";
import { loanInputsFor } from "@/lib/loans";
import { loanPaymentsBesideBills } from "@tally/core/loans";
import { userCategories } from "@/lib/userCategories";
import { getUserTimezone } from "@/lib/userTimezone";
import { todayInZone } from "@tally/core/zonedDate";
import { toNetWorthCurrency } from "@tally/core/fx";
import { accountDisplayName } from "@tally/core/accountName";
import { alreadyCharged, type ForecastFrequency } from "@tally/core/forecast";
import { daysBefore, qualifiesAsUpcoming, UPCOMING_GRACE_DAYS } from "@tally/core/overviewView";
import { detectPaycheques, primaryPaycheque, type Paycheque } from "@tally/core/paycheque";
import { accountKindLabel, effectiveSubtype } from "@tally/core/accountKind";
import { choosePayday, computeSafeToSpend, countsAsCash, nextScheduledPayday, type SafeToSpend } from "@tally/core/safeToSpend";

/** How far back deposits are read to find a paycheque: enough for six monthly ones. */
const PAYCHEQUE_LOOKBACK_DAYS = 200;
/** Bills and cards are read this far ahead; the window never runs past a month and a bit. */
const LOOKAHEAD_DAYS = 45;

export interface SafeToSpendResult extends SafeToSpend {
  /** The detected paycheque behind payday (confident or not), for Settings' "Next paycheque". */
  paycheque: Paycheque | null;
}

/** Category names that mean pay, whatever the user calls it. */
const PAY_CATEGORY = /\b(pay ?(che(ck|que)|cheque)s?|payroll|salary|wages?|pay)\b/i;
const NOT_PAY_PFC = new Set(["INCOME_INTEREST_EARNED", "INCOME_DIVIDENDS", "INCOME_TAX_REFUND"]);

/** Synced deposits the paycheque detector reads: income (by category, or Plaid's INCOME), and the rest marked as weaker evidence. */
async function incomeDeposits(userId: string, today: string) {
  const uc = userCategories(userId); // the user's own names for categories
  const rows = await db
    .select({
      id: schema.transactions.id,
      accountId: schema.transactions.accountId,
      merchantName: schema.transactions.merchantName,
      name: schema.transactions.name,
      amount: schema.transactions.amount,
      postedDate: schema.transactions.postedDate,
      authorizedDate: schema.transactions.authorizedDate,
      pfcPrimary: schema.transactions.pfcPrimary,
      pfcDetailed: schema.transactions.pfcDetailed,
      isTransfer: schema.transactions.isTransfer,
      categoryKind: uc.kind,
      categoryName: uc.name,
    })
    .from(schema.transactions)
    .leftJoin(uc, eq(schema.transactions.categoryId, uc.id))
    .where(
      and(
        eq(schema.transactions.userId, userId),
        gt(schema.transactions.amount, 0),
        eq(schema.transactions.isPending, false),
        // An income schedule's own generated paycheques aren't evidence of a real one.
        isNull(schema.transactions.incomeScheduleId),
        gte(schema.transactions.postedDate, daysBefore(today, PAYCHEQUE_LOOKBACK_DAYS)),
      ),
    );
  return rows
    .filter((r) => !NOT_PAY_PFC.has(r.pfcDetailed ?? "") || PAY_CATEGORY.test(r.categoryName ?? ""))
    .map((r) => ({
      evidence: r.isTransfer ? ("transfer" as const) : r.categoryKind === "income" || r.pfcPrimary === "INCOME" ? undefined : ("other" as const),
      isPay: (r.categoryKind === "income" && PAY_CATEGORY.test(r.categoryName ?? "")) || (r.categoryKind == null && r.pfcDetailed === "INCOME_WAGES"),
      id: r.id,
      accountId: r.accountId,
      merchantName: r.merchantName,
      name: r.name,
      amount: r.amount,
      date: r.authorizedDate ?? r.postedDate,
    }));
}

/** The user's paycheque (the biggest steady one), whether or not it's confident yet. */
export async function paychequeFor(userId: string, today: string): Promise<Paycheque | null> {
  const found = detectPaycheques(await incomeDeposits(userId, today), today);
  return primaryPaycheque(found) ?? found[0] ?? null;
}

export async function safeToSpendFor(userId: string): Promise<SafeToSpendResult> {
  const today = todayInZone(await getUserTimezone(userId));
  const cutoff = daysBefore(today, -LOOKAHEAD_DAYS);

  const [accountRows, [user], streamRows, cards, schedules, paycheque, loans] = await Promise.all([
    db
      .select({
        id: schema.accounts.id,
        name: schema.accounts.name,
        nickname: schema.accounts.nickname,
        mask: schema.accounts.mask,
        type: schema.accounts.type,
        subtype: schema.accounts.subtype,
        subtypeOverride: schema.accounts.subtypeOverride,
        currency: schema.accounts.currency,
        countsAsCash: schema.accounts.countsAsCash,
        paymentDueDay: schema.accounts.paymentDueDay,
        currentBalance: schema.accounts.currentBalance,
        availableBalance: schema.accounts.availableBalance,
        isHidden: schema.accounts.isHidden,
        syncedAt: schema.plaidItems.lastSyncedAt,
        isManual: schema.accounts.isManual,
        balanceAsOf: schema.accounts.balanceAsOf,
      })
      .from(schema.accounts)
      .leftJoin(schema.plaidItems, eq(schema.accounts.itemId, schema.plaidItems.id))
      .where(and(eq(schema.accounts.userId, userId), inArray(schema.accounts.type, ["depository", "credit"]), liveAccount)),
    db.select({ cushion: schema.users.safeToSpendCushion }).from(schema.users).where(eq(schema.users.id, userId)).limit(1),
    db
      .select({
        id: schema.recurringStreams.id,
        description: schema.recurringStreams.description,
        merchantKey: schema.recurringStreams.merchantKey,
        averageAmount: schema.recurringStreams.averageAmount,
        predictedNextDate: schema.recurringStreams.predictedNextDate,
        manualNextDueDate: schema.recurringStreams.manualNextDueDate,
        status: schema.recurringStreams.status,
        frequency: schema.recurringStreams.frequency,
        lastDate: schema.recurringStreams.lastDate,
        accountId: schema.recurringStreams.accountId,
        isManual: schema.recurringStreams.isManual,
      })
      .from(schema.recurringStreams)
      .where(and(eq(schema.recurringStreams.userId, userId), isNull(schema.recurringStreams.dismissedAt))),
    creditCardsForUser(userId),
    db
      .select({ dayAnchors: schema.incomeSchedules.dayAnchors })
      .from(schema.incomeSchedules)
      .where(and(eq(schema.incomeSchedules.userId, userId), eq(schema.incomeSchedules.active, true))),
    paychequeFor(userId, today),
    loanInputsFor(userId),
  ]);

  const currencyOf = new Map(accountRows.map((a) => [a.id, a.currency]));
  const dueDayOf = new Map(accountRows.map((a) => [a.id, a.paymentDueDay]));

  const accounts = await Promise.all(
    accountRows
      .filter((a) => !a.isHidden)
      .map(async (a) => ({
        id: a.id,
        name: accountDisplayName(a.name, a.nickname) + (a.mask ? ` ····${a.mask}` : ""),
        type: a.type,
        subtype: effectiveSubtype(a.type, a.subtype, a.subtypeOverride),
        countsAsCash: a.countsAsCash,
        balance: await toNetWorthCurrency(a.availableBalance ?? a.currentBalance ?? 0, a.currency),
        // A manual account has no sync: its balance is as fresh as its last edit.
        syncedAt: (a.isManual ? a.balanceAsOf : a.syncedAt)?.toISOString() ?? null,
      })),
  );

  const from = daysBefore(today, UPCOMING_GRACE_DAYS);
  const bills = await Promise.all(
    streamRows
      .map((s) => ({ ...s, dueDate: s.manualNextDueDate ?? s.predictedNextDate }))
      .filter((s) => qualifiesAsUpcoming(s, from, cutoff) && !alreadyCharged({ lastDate: s.lastDate, frequency: s.frequency as ForecastFrequency }, s.dueDate!))
      .map(async (s) => ({
        id: s.id,
        label: s.description ?? s.merchantKey,
        amount: await toNetWorthCurrency(Math.abs(s.averageAmount), (s.accountId && currencyOf.get(s.accountId)) || "CAD"),
        dueDate: s.dueDate!,
        accountId: s.accountId,
      })),
  );

  // Loan payments, unless a detected bill already is one (@tally/core/loans;
  // the same rule Forecast applies, so the two screens agree). Only bills
  // that come out of cash can stand for a loan payment.
  const creditIds = new Set(accountRows.filter((a) => a.type === "credit").map((a) => a.id));
  const loanBills = loanPaymentsBesideBills(
    loans,
    bills.filter((b) => b.accountId == null || !creditIds.has(b.accountId)).map((b) => ({ amount: b.amount, date: b.dueDate })),
    today,
    from,
    cutoff,
  ).map((p) => ({ id: `loan:${p.accountId}:${p.date}`, label: `${p.label} payment`, amount: p.amount, dueDate: p.date, accountId: null, loanAccountId: p.accountId }));

  const cardInputs = await Promise.all(
    cards.map(async (c) => {
      const view = viewForCard(c, today);
      return {
        accountId: c.accountId,
        label: accountDisplayName(c.name, c.nickname) + (c.mask ? ` ····${c.mask}` : ""),
        left: view.left == null ? null : await toNetWorthCurrency(view.left, c.currency),
        dueDate: c.liability?.nextPaymentDueDate ?? null,
        dueDay: dueDayOf.get(c.accountId) ?? null,
      };
    }),
  );

  const scheduled = nextScheduledPayday(
    schedules.map((s) => s.dayAnchors),
    today,
  );
  const payday = choosePayday(paycheque?.confident ? paycheque : null, scheduled, today);

  const result = computeSafeToSpend({
    accounts,
    bills: [...bills, ...loanBills],
    cards: cardInputs,
    cushion: user?.cushion ?? 0,
    payday,
    today,
    now: new Date().toISOString(),
  });
  return { ...result, paycheque };
}

export interface SafeToSpendSettingsData {
  cushion: number;
  /** Bank accounts, each with whether it counts now (the user's choice or its type's default). */
  accounts: { id: string; label: string; kind: string; counts: boolean }[];
  /** Cards whose bank reports no due date, with the day the user entered (or null). */
  cards: { id: string; label: string; dueDay: number | null }[];
}

/** What Settings → Safe to spend edits, on web and mobile (GET /api/safe-to-spend/settings). */
export async function safeToSpendSettingsFor(userId: string): Promise<SafeToSpendSettingsData> {
  const [[user], rows] = await Promise.all([
    db.select({ cushion: schema.users.safeToSpendCushion }).from(schema.users).where(eq(schema.users.id, userId)).limit(1),
    db
      .select({
        id: schema.accounts.id,
        name: schema.accounts.name,
        nickname: schema.accounts.nickname,
        mask: schema.accounts.mask,
        type: schema.accounts.type,
        subtype: schema.accounts.subtype,
        subtypeOverride: schema.accounts.subtypeOverride,
        countsAsCash: schema.accounts.countsAsCash,
        paymentDueDay: schema.accounts.paymentDueDay,
        reportedDue: schema.liabilitiesCredit.nextPaymentDueDate,
      })
      .from(schema.accounts)
      .leftJoin(schema.liabilitiesCredit, eq(schema.liabilitiesCredit.accountId, schema.accounts.id))
      .where(and(eq(schema.accounts.userId, userId), eq(schema.accounts.isHidden, false), liveAccount)),
  ]);
  const label = (a: (typeof rows)[number]) => accountDisplayName(a.name, a.nickname) + (a.mask ? ` ····${a.mask}` : "");
  return {
    cushion: user?.cushion ?? 0,
    accounts: rows
      .filter((a) => a.type === "depository")
      .map((a) => {
        const subtype = effectiveSubtype(a.type, a.subtype, a.subtypeOverride);
        return { id: a.id, label: label(a), kind: subtype ? accountKindLabel(a.type, subtype) : "Bank account", counts: countsAsCash({ ...a, subtype }) };
      }),
    cards: rows.filter((a) => a.type === "credit" && !a.reportedDue).map((a) => ({ id: a.id, label: label(a), dueDay: a.paymentDueDay })),
  };
}
