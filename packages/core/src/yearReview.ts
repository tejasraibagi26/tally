import { lastReached, type NetWorthPointInput } from "./goalMath";

/**
 * Year in review: a calendar year's money, shaped for the review page (web
 * and mobile). Pure: callers load the year's monthly totals, categories,
 * merchants, net worth and subscriptions, and pass "today" (YYYY-MM-DD,
 * user's zone) so a year still in progress reads as "so far".
 */

export interface YearMonthInput {
  month: string; // YYYY-MM-01
  income: number; // cents
  spend: number; // cents, positive
}

export interface YearRankInput {
  key: string;
  label: string;
  colorSlot: number;
  total: number; // cents, positive
  count?: number; // transactions, for merchants
}

export interface YearReviewInput {
  year: number;
  today: string;
  months: YearMonthInput[];
  categories: YearRankInput[];
  merchants: YearRankInput[];
  /** The first net worth snapshot in the year (or the last before it), and now. */
  netWorthStart: { date: string; net: number } | null;
  netWorthNow: number;
  subscriptions: { activeCount: number; monthlyTotal: number };
  transactionCount: number;
  /** The year's net worth snapshots, oldest first. */
  netWorthPoints?: NetWorthPointInput[];
  /** The goal whose deadline fell in the year. */
  goal?: { targetCents: number; startCents: number; startDate: string } | null;
  /** The year before, only when every one of its months has something in it. */
  previous?: { income: number; spend: number } | null;
}

export interface YearReview {
  year: number;
  /** The year isn't over: every label says "so far". */
  inProgress: boolean;
  /** Months that have started, January first. */
  months: (YearMonthInput & { label: string })[];
  income: number;
  spend: number;
  saved: number;
  /** saved ÷ income; null with no income. */
  savingsRate: number | null;
  /** Among finished months with any spend. Null until one has finished. */
  biggestMonth: (YearMonthInput & { label: string }) | null;
  calmestMonth: (YearMonthInput & { label: string }) | null;
  averageMonthlySpend: number;
  topCategories: (YearRankInput & { share: number })[];
  topMerchants: (YearRankInput & { share: number })[];
  netWorth: { start: number; startDate: string; now: number; change: number; fromJan1: boolean } | null;
  subscriptions: { activeCount: number; yearlyTotal: number };
  transactionCount: number;
  /** Net worth at each month's end, for a small line. */
  netWorthLine: number[];
  /** How the year's goal ended. */
  goal: { target: number; net: number; progress: number; reachedOn: string | null } | null;
  /** The finished month that kept the most. */
  bestMonth: (YearMonthInput & { label: string; saved: number }) | null;
  /** The place paid most often, at least MIN_VISITS times. */
  mostVisited: { label: string; count: number; total: number } | null;
  /** Spend against the year before, as a fraction (0.06 = 6% more). */
  spendChange: number | null;
}

const TOP = 5;
/** Under this many payments "most often" isn't saying much. */
const MIN_VISITS = 12;

function monthLabel(month: string): string {
  return new Date(`${month}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });
}

export function buildYearReview(input: YearReviewInput): YearReview {
  const { year, today } = input;
  const inProgress = today < `${year + 1}-01-01`;
  const started = input.months
    .filter((m) => m.month <= today && m.month.startsWith(String(year)))
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((m) => ({ ...m, label: monthLabel(m.month) }));

  const income = started.reduce((s, m) => s + m.income, 0);
  const spend = started.reduce((s, m) => s + m.spend, 0);
  const saved = income - spend;

  // A month counts toward "biggest" and "calmest" once it's over: the current one is still filling up.
  const currentMonth = `${today.slice(0, 7)}-01`;
  const finished = started.filter((m) => m.month < currentMonth && m.spend > 0);
  const bySpend = [...finished].sort((a, b) => b.spend - a.spend);

  const rank = (rows: YearRankInput[]) => {
    const total = rows.reduce((s, r) => s + r.total, 0) || 1;
    return [...rows]
      .sort((a, b) => b.total - a.total)
      .slice(0, TOP)
      .map((r) => ({ ...r, share: r.total / total }));
  };

  const ns = input.netWorthStart;
  const points = input.netWorthPoints ?? [];
  const monthEnds = new Map(points.map((pt) => [pt.asOfDate.slice(0, 7), pt.net])); // oldest first, so the last of each month wins
  const g = input.goal;
  const reachedOn = g ? lastReached(points, g.targetCents, g.startDate) : null;
  const way = g ? (g.targetCents > g.startCents ? (input.netWorthNow - g.startCents) / (g.targetCents - g.startCents) : input.netWorthNow >= g.targetCents ? 1 : 0) : 0;
  const best = [...finished].sort((a, b) => b.income - b.spend - (a.income - a.spend))[0];
  const visited = [...input.merchants].sort((a, b) => (b.count ?? 0) - (a.count ?? 0))[0];
  const prev = input.previous;
  return {
    year,
    inProgress,
    months: started,
    income,
    spend,
    saved,
    savingsRate: income > 0 ? saved / income : null,
    biggestMonth: bySpend[0] ?? null,
    calmestMonth: bySpend.length > 1 ? bySpend.at(-1)! : null,
    averageMonthlySpend: finished.length ? Math.round(finished.reduce((s, m) => s + m.spend, 0) / finished.length) : 0,
    topCategories: rank(input.categories),
    topMerchants: rank(input.merchants),
    netWorth: ns ? { start: ns.net, startDate: ns.date, now: input.netWorthNow, change: input.netWorthNow - ns.net, fromJan1: ns.date <= `${year}-01-07` } : null,
    subscriptions: { activeCount: input.subscriptions.activeCount, yearlyTotal: input.subscriptions.monthlyTotal * 12 },
    transactionCount: input.transactionCount,
    netWorthLine: [...monthEnds.values()],
    goal: g ? { target: g.targetCents, net: input.netWorthNow, progress: Math.min(1, Math.max(0, way)), reachedOn } : null,
    bestMonth: best && best.income > best.spend ? { ...best, saved: best.income - best.spend } : null,
    mostVisited: visited && (visited.count ?? 0) >= MIN_VISITS ? { label: visited.label, count: visited.count!, total: visited.total } : null,
    spendChange: prev && prev.spend > 0 && !inProgress ? (spend - prev.spend) / prev.spend : null,
  };
}

/** "2026 so far" while the year runs, "2026" after. */
export function yearTitle(r: Pick<YearReview, "year" | "inProgress">): string {
  return r.inProgress ? `${r.year} so far` : String(r.year);
}

/** The most recent year that has finished: a review only covers whole years. */
export function latestCompleteYear(today: string): number {
  return Number(today.slice(0, 4)) - 1;
}

/**
 * The finished year the app features (nav sticker, Overview strip and
 * banner): only in January, right after it ends. Null the rest of the year.
 */
export function featuredReviewYear(today: string): number | null {
  return Number(today.slice(5, 7)) === 1 ? latestCompleteYear(today) : null;
}
