/** Pure recurring/subscription detection (WORK.md §7.5) — no DB import, testable without Postgres. */

export type RecurringFrequency = "weekly" | "biweekly" | "monthly" | "quarterly" | "annual";
export type RecurringStatus = "active" | "at_risk" | "cancelled";

const FREQUENCY_TARGET_DAYS: Record<RecurringFrequency, number> = {
  weekly: 7,
  biweekly: 14,
  monthly: 30,
  quarterly: 91,
  annual: 365,
};

export interface RecurringCandidate {
  id: string;
  accountId: string;
  categoryId: string | null;
  merchantKey: string; // pre-normalized — see normalizeMerchantKey()
  description: string;
  amount: number; // cents, signed
  postedDate: string; // YYYY-MM-DD
  billedDate?: string | null; // YYYY-MM-DD, Plaid's authorized_date -- see isMonthlyPair
  pending?: boolean; // settles a bill (paymentFor) but is never detected from
}

export interface DetectedStream {
  merchantKey: string;
  description: string;
  accountId: string;
  categoryId: string | null;
  averageAmount: number; // cents, signed (preserves the direction of the underlying transactions)
  frequency: RecurringFrequency;
  lastDate: string;
  predictedNextDate: string;
  status: RecurringStatus;
  confidence: number; // 0–1
  transactionIds: string[];
}

/** Strips store numbers/reference codes so "WHOLEFDS MKT #103" and "AMAZON.COM*A1B2C3" cluster with their own merchant, not each transaction's unique suffix. */
export function normalizeMerchantKey(nameOrMerchant: string): string {
  return nameOrMerchant
    .toLowerCase()
    .replace(/#\s*\w+$/, "")
    .replace(/\*\w+$/, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function daysBetween(a: string, b: string): number {
  return (new Date(b + "T00:00:00Z").getTime() - new Date(a + "T00:00:00Z").getTime()) / 86_400_000;
}

function addDays(date: string, days: number): string {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + Math.round(days));
  return d.toISOString().slice(0, 10);
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2 : (sorted[mid] ?? 0);
}

function closestFrequency(days: number): RecurringFrequency {
  let best: RecurringFrequency = "monthly";
  let bestDiff = Infinity;
  for (const [freq, target] of Object.entries(FREQUENCY_TARGET_DAYS) as [RecurringFrequency, number][]) {
    const diff = Math.abs(days - target);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = freq;
    }
  }
  return best;
}

/** $1 amount band — subscriptions repeat at (near-)identical amounts; a wider band risks conflating two different merchants sharing a merchantKey collision. */
function amountBand(amountCents: number): number {
  return Math.round(Math.abs(amountCents) / 100);
}

// An annual subscription only charges once a year, so waiting for the usual
// ≥3-occurrence bar would take 2+ years of history before it's ever
// surfaced. A single ~365-day gap between two same-merchant/same-amount-band
// charges is a much tighter tell than two occurrences of, say, a monthly
// charge, so it's allowed to promote to a (low-confidence, amortizeMonthly
// defaults false — see schema.ts) annual candidate on its own.
const ANNUAL_TWO_OCCURRENCE_GAP_RANGE: [number, number] = [350, 380];

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

// Waiting for a third charge means a new monthly subscription only shows up
// after ~60 days. Two charges promote on their own when they have the exact
// same name and amount (to the cent) and the second lands within
// MONTHLY_PAIR_DAY_TOLERANCE days of one month after the first. The tolerance
// absorbs weekends, holidays and settlement lag; a day past the end of the
// shorter month counts as its last day (Jan 31 -> Feb 28). Uses billedDate
// (Plaid's authorized_date) when there is one -- it's when the merchant
// actually charged, so it drifts far less than the posted date.
const MONTHLY_PAIR_DAY_TOLERANCE = 3;

function oneMonthLater(date: string): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const target = new Date(Date.UTC(y, m, 1)); // first of the next month
  target.setUTCDate(Math.min(d, daysInMonth(target.getUTCFullYear(), target.getUTCMonth() + 1)));
  return target.toISOString().slice(0, 10);
}

function isMonthlyPair(a: RecurringCandidate, b: RecurringCandidate): boolean {
  if (a.description !== b.description || a.amount !== b.amount) return false;
  const expected = oneMonthLater(a.billedDate ?? a.postedDate);
  return Math.abs(daysBetween(expected, b.billedDate ?? b.postedDate)) <= MONTHLY_PAIR_DAY_TOLERANCE;
}

/**
 * Groups by merchant + account + amount band, requires ≥3 occurrences with
 * a stable interval (every gap within ±4 days of the median gap) to promote
 * to a stream — except a two-occurrence group whose single gap lands in the
 * annual band, which promotes on its own (see ANNUAL_TWO_OCCURRENCE_GAP_RANGE
 * above), or an exactly matching monthly pair (see isMonthlyPair). `now` is injected (not `new Date()`) so status classification is a
 * pure, testable function of its inputs.
 */
export function detectRecurringStreams(candidates: RecurringCandidate[], now: string): DetectedStream[] {
  const groups = new Map<string, RecurringCandidate[]>();
  for (const c of candidates) {
    if (c.pending) continue;
    const key = `${c.accountId}::${c.merchantKey}::${c.amount < 0 ? "out" : "in"}::${amountBand(c.amount)}`; // a refund isn't a payment
    groups.set(key, [...(groups.get(key) ?? []), c]);
  }

  const streams: DetectedStream[] = [];
  for (const group of groups.values()) {
    const sorted = [...group].sort((a, b) => a.postedDate.localeCompare(b.postedDate));

    const gaps: number[] = [];
    for (let i = 1; i < sorted.length; i++) {
      gaps.push(daysBetween(sorted[i - 1]!.postedDate, sorted[i]!.postedDate));
    }

    const isAnnualPair =
      group.length === 2 &&
      gaps[0]! >= ANNUAL_TWO_OCCURRENCE_GAP_RANGE[0] &&
      gaps[0]! <= ANNUAL_TWO_OCCURRENCE_GAP_RANGE[1];
    const isPair = isAnnualPair || (group.length === 2 && isMonthlyPair(sorted[0]!, sorted[1]!));
    if (group.length < 3 && !isPair) continue;

    const medianGap = median(gaps);
    if (medianGap <= 0) continue;

    const maxDeviation = Math.max(...gaps.map((g) => Math.abs(g - medianGap)));
    const stable = isPair || maxDeviation <= 4;
    if (!stable) continue;

    const last = sorted[sorted.length - 1]!;
    const predictedNextDate = addDays(last.postedDate, medianGap);
    const daysPastPredicted = daysBetween(predictedNextDate, now);

    let status: RecurringStatus;
    if (daysPastPredicted <= 10) status = "active";
    else if (daysPastPredicted <= medianGap + 10) status = "at_risk";
    else status = "cancelled";

    const averageAmount = Math.round(sorted.reduce((sum, c) => sum + c.amount, 0) / sorted.length);
    const stabilityScore = isPair ? 1 : Math.max(0, 1 - maxDeviation / 4);
    const countBonus = Math.min(1, sorted.length / 6);
    // Two points are much weaker evidence than a run of them (no way yet to
    // tell a coincidence from a real cadence), so halve the usual formula's
    // result for a two-charge pair.
    const confidence = Math.max(0, Math.min(1, (stabilityScore * 0.7 + countBonus * 0.3) * (isPair ? 0.5 : 1)));

    streams.push({
      merchantKey: last.merchantKey,
      description: last.description,
      accountId: last.accountId,
      categoryId: last.categoryId,
      averageAmount,
      frequency: closestFrequency(medianGap),
      lastDate: last.postedDate,
      predictedNextDate,
      status,
      confidence,
      transactionIds: sorted.map((c) => c.id),
    });
  }

  return streams;
}

/** One stream per merchant and account, the most recently charged: that's how they're stored, and an old price must not replace the current one. */
export function latestPerMerchant(streams: DetectedStream[]): DetectedStream[] {
  const byKey = new Map<string, DetectedStream>();
  for (const s of streams) {
    const key = `${s.accountId}::${s.merchantKey}`;
    const kept = byKey.get(key);
    if (!kept || s.lastDate > kept.lastDate) byKey.set(key, s);
  }
  return [...byKey.values()];
}

/** How early a charge can come and still pay this cycle's bill. Under half the period, so last cycle's never does. */
export const PAID_EARLY_DAYS: Record<RecurringFrequency, number> = { weekly: 3, biweekly: 5, monthly: 10, quarterly: 10, annual: 10 };

/** Words that open many merchants' names, so sharing one says nothing. */
const SHARED_FIRST_WORDS = new Set(["the", "paypal", "google", "apple", "amazon", "payment", "bill", "preauthorized", "online", "visa", "interac"]);

/** Two normalized names for one merchant: "rogers", "rogers wireless", "rogers communications". */
export function sameMerchant(a: string, b: string): boolean {
  if (a === b || a.startsWith(`${b} `) || b.startsWith(`${a} `)) return true;
  const [x, y] = [a.split(" ")[0]!, b.split(" ")[0]!];
  return x === y && x.length >= 4 && !SHARED_FIRST_WORDS.has(x);
}

export interface StoredBill {
  merchantKey: string;
  accountId: string | null;
  averageAmount: number;
  frequency: RecurringFrequency;
  lastDate: string | null;
  /** The user's date, else the predicted one. */
  dueDate: string;
}

/**
 * The charge that paid a bill detection hasn't moved on: detection only
 * groups the same name, account and $1 band at a steady gap, but a real
 * bill's total moves, it can come early, still be pending, use another card
 * or arrive under another form of the name. `free` is the charges no stream
 * has claimed. Without this a paid bill reads "Overdue".
 */
export function paymentFor(bill: StoredBill, free: RecurringCandidate[], now: string): RecurringCandidate | null {
  if (bill.averageAmount >= 0) return null;
  const from = addDays(bill.dueDate, -PAID_EARLY_DAYS[bill.frequency]);
  const nearby = addDays(now, -120);
  const theirs = free.filter((c) => c.amount < 0 && c.postedDate <= now && c.postedDate >= nearby && sameMerchant(bill.merchantKey, c.merchantKey));
  const due = theirs.filter((c) => c.postedDate >= from && (bill.lastDate == null || c.postedDate > bill.lastDate));

  const off = (c: RecurringCandidate) => Math.abs(c.amount - bill.averageAmount);
  const paid = due.filter((c) => {
    // The only other charge from this merchant is almost surely the bill. A
    // shop with other purchases needs a closer total, or the same one.
    const same = c.merchantKey === bill.merchantKey && c.accountId === bill.accountId;
    const within = theirs.length === 1 ? 0.5 : same ? 0.25 : 0;
    return off(c) <= Math.max(100, Math.abs(bill.averageAmount) * within);
  });
  return paid.sort((a, b) => off(a) - off(b))[0] ?? null;
}

/** The next date after a bill was paid, keeping the gap it was predicted with. */
export function nextAfterPayment(bill: { lastDate: string | null; predictedNextDate: string | null; frequency: RecurringFrequency }, paidOn: string): string {
  const gap = bill.lastDate && bill.predictedNextDate ? daysBetween(bill.lastDate, bill.predictedNextDate) : FREQUENCY_TARGET_DAYS[bill.frequency];
  return addDays(paidOn, gap);
}
