import { db, schema } from "@/db";
import { isLiveAccountRow } from "@/lib/liveAccounts";
import { and, eq, gte, lt, sql } from "drizzle-orm";
import { Landmark, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/cn";
import { requireUserId } from "@/lib/session";
import { formatCents, formatPercent } from "@tally/core/money";
import { getBudgetsForMonth } from "@/lib/budgets";
import { monthRange, monthLastDay, shiftMonth, computeBurnRateProjection } from "@tally/core/budgetMath";
import { monthTotals, categoryBreakdown, cashFlowTrend, dailySpend } from "@/lib/analytics";
import { netWorthTrend } from "@/lib/networth";
import { NET_WORTH_CURRENCY, toNetWorthCurrency } from "@tally/core/fx";
import { trimLeadingEmptyMonths } from "@tally/core/cashFlowMath";
import { creditCardsForUser, utilizationFor } from "@/lib/liabilities";
import { latestHoldingsForUser, portfolioValue } from "@/lib/portfolio";
import { Card, CardHeader } from "@/components/ui/Card";
import { CategoryAvatar } from "@/components/transactions/CategoryAvatar";
import { listUserCategories } from "@/lib/userCategories";
import { PageHeader, SyncFreshness } from "@/components/ui/PageHeader";
import { StatTile } from "@/components/ui/StatTile";
import { EmptyState } from "@/components/ui/EmptyState";
import { NetWorthChart } from "@/components/charts/NetWorthChart";
import { CashFlowChart } from "@/components/charts/CashFlowChart";
import { CategorySpendBar } from "@/components/charts/CategorySpendBar";
import { BudgetMeterList } from "@/components/budgets/BudgetMeterList";
import { LinkButton } from "@/components/plaid/LinkButton";
import { MOCK_MODE } from "@/lib/config";
import Link from "next/link";
import { prefersGoalView } from "@/lib/goalView";
import { savingLedger } from "@/lib/goalLedger";
import { GoalStand } from "@/components/goalview/GoalStand";
import { PaceSplit } from "@/components/goalview/PaceSplit";
import { SavingLedger } from "@/components/goalview/SavingLedger";
import { GoalCosts } from "@/components/goalview/GoalCosts";
import { NetWorthRangeCard } from "@/components/goalview/NetWorthRangeCard";
import { getUserTimezone } from "@/lib/userTimezone";
import { calmLook } from "@/lib/lookServer";
import { GoalHome } from "@/components/calm/GoalHome";
import { todayInZone } from "@tally/core/zonedDate";
import { monthSummary } from "@tally/core/budgetView";
import { greetingFor, leftToSpendLine, onPaceDays } from "@tally/core/popView";
import { OnPaceCard, TallyUpBanner, YearReviewBanner } from "@/components/overview/PopOverview";
import { featuredReviewYear } from "@tally/core/yearReview";
import { SafeToSpendCard } from "@/components/overview/SafeToSpend";
import { safeToSpendFor } from "@/lib/safeToSpend";
import { spendAllowance } from "@tally/core/spendAllowance";
import { monthlyNeed } from "@tally/core/goalMath";
import { GoalCard } from "@/components/goals/GoalCard";
import { goalSummary, goalsIntroSeen } from "@/lib/goals";
import { GoalIntroModal } from "@/components/goals/GoalIntroModal";
import { ForecastIntroModal } from "@/components/forecast/ForecastIntroModal";
import { seenAnnouncements } from "@/lib/announcements";

// A short, increasing entrance delay per major section so the page arrives
// in a quick cascade rather than all at once. Kept small (120ms apart) so
// it reads as "alive," not like a slow reveal you have to wait through.
function reveal(step: number): React.CSSProperties {
  return { animation: `fade-in-up 420ms ease-out ${step * 120}ms both` };
}

function pctChip(current: number, prior: number): { direction: "up" | "down"; pctLabel: string } | null {
  if (prior === 0) return null;
  const change = (current - prior) / Math.abs(prior);
  return { direction: change >= 0 ? "up" : "down", pctLabel: formatPercent(Math.abs(change)) };
}

/** `today` is the user's own date (todayInZone), so the year only shows for last year's rows. */
function relativeDate(dateStr: string, today: string): string {
  const sameYear = dateStr.slice(0, 4) === today.slice(0, 4);
  return new Date(`${dateStr}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: sameYear ? undefined : "numeric", timeZone: "UTC" });
}

export default async function OverviewPage() {
  const userId = await requireUserId();

  const allAccounts = await db.query.accounts.findMany({ where: eq(schema.accounts.userId, userId) });
  const allItems = await db.query.plaidItems.findMany({ where: eq(schema.plaidItems.userId, userId) });
  // Disconnected banks keep their history (so spending and budgets below still
  // include them) but their balances are frozen: leave them out of net worth,
  // the account count and connection health (lib/liveAccounts.ts).
  const disconnectedIds = new Set(allItems.filter((i) => i.disconnectedAt).map((i) => i.id));
  const accounts = allAccounts.filter((a) => isLiveAccountRow(a, disconnectedIds));
  const items = allItems.filter((i) => !i.disconnectedAt);

  if (allAccounts.length === 0) {
    return (
      <div className="ui-page">
        <div className="mb-6">
          <PageHeader title="Overview" />
        </div>
        <Card className="p-12">
          <EmptyState
            icon={Landmark}
            title="Nothing connected yet"
            description="Connect a bank, credit card, or brokerage account to see your net worth, spend, and budgets here."
            action={<LinkButton mode="create" label="Connect an account" mock={MOCK_MODE} />}
          />
        </Card>
      </div>
    );
  }

  // The calm look (lib/look.ts) has its own home, built around the goal.
  if (await calmLook()) {
    const [introSeen, seen, goal] = await Promise.all([goalsIntroSeen(userId), seenAnnouncements(userId), goalSummary(userId)]);
    return (
      <>
        <GoalHome userId={userId} broken={items.filter((i) => i.status !== "healthy").map((i) => i.institutionName ?? "A bank")} />
        <GoalIntroModal show={!introSeen && !goal} />
        <ForecastIntroModal show={!seen.includes("forecast") && (introSeen || !!goal)} />
      </>
    );
  }

  // Both in the user's timezone, so the month and day don't roll over at UTC midnight.
  const timeZone = await getUserTimezone(userId);
  const today = todayInZone(timeZone);
  const month = today.slice(0, 7) + "-01";
  const priorMonth = shiftMonth(month, -1);
  const { start: monthStart } = monthRange(month);
  const monthEnd = monthLastDay(month);

  const [budgets, thisMonth, lastMonth, breakdown, netWorthPoints, recentTx, cards, cashFlowMonths, holdings, spendByDay, [toReview], userCategories] = await Promise.all([
    getBudgetsForMonth(userId, month),
    monthTotals(userId, month),
    monthTotals(userId, priorMonth),
    categoryBreakdown(userId, month),
    netWorthTrend(userId, 365),
    db.query.transactions.findMany({
      where: eq(schema.transactions.userId, userId),
      orderBy: (t, { desc }) => [desc(t.postedDate), desc(t.createdAt)],
      limit: 6,
    }),
    creditCardsForUser(userId),
    cashFlowTrend(userId, 12),
    latestHoldingsForUser(userId),
    // Tally Pop's on-pace streak and "N to tally up" (the review queue's own scope: this month, transfers aside).
    dailySpend(userId, month),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.transactions)
      .where(
        and(
          eq(schema.transactions.userId, userId),
          eq(schema.transactions.reviewed, false),
          eq(schema.transactions.isTransfer, false),
          gte(schema.transactions.postedDate, monthStart),
          lt(schema.transactions.postedDate, monthRange(month).end),
        ),
      ),
    // Recent activity's category icons, named and colored as the user sees them.
    listUserCategories(userId),
  ]);
  const categoryById = new Map(userCategories.map((c) => [c.id, c]));

  // Converted before summing, like the Accounts page and the snapshots this is
  // compared with: raw USD and CAD cents can't be added together.
  const signedBalances = await Promise.all(
    accounts.map(async (a) => {
      const cents = a.currentBalance != null ? await toNetWorthCurrency(a.currentBalance, a.currency) : 0;
      if (a.type === "depository" || a.type === "investment") return cents;
      return a.type === "credit" || a.type === "loan" ? -cents : 0;
    }),
  );
  const netWorth = signedBalances.reduce((sum, c) => sum + c, 0);
  // netWorthPoints is ascending by date: walk backwards for the last snapshot before this month began,
  // the same baseline as mobile's Overview.
  // No chip at all (rather than a misleading "0%") when there's no real history to compare against yet.
  const netWorthAtMonthStart = [...netWorthPoints].reverse().find((p) => p.asOfDate < month)?.net;
  const netWorthDelta = netWorthAtMonthStart != null ? pctChip(netWorth, netWorthAtMonthStart) : null;

  const brokenItems = items.filter((i) => i.status !== "healthy").length;
  const utilization = await utilizationFor(cards);

  // `month` is always the current month (see todayFor() above), so "today" always falls within it.
  const daysElapsed = Number(today.slice(8, 10));
  const daysInMonth = new Date(monthEnd + "T00:00:00Z").getUTCDate();
  const projectedSpend = computeBurnRateProjection(thisMonth.spend, daysElapsed, daysInMonth);

  const spendDelta = pctChip(thisMonth.spend, lastMonth.spend);
  const incomeDelta = pctChip(thisMonth.income, lastMonth.income);
  const investmentsTotal = portfolioValue(holdings);
  // The chart drops leading months with no data (CashFlowChart), so the
  // header names the span actually shown rather than a fixed "12 months".
  const cashFlowShown = trimLeadingEmptyMonths(cashFlowMonths).length;
  const cashFlowMeta = cashFlowShown > 1 ? `Last ${cashFlowShown} months` : cashFlowShown === 1 ? "This month" : undefined;

  const totalBudgeted = budgets.reduce((s, b) => s + b.amount + b.rolloverFromPrior, 0);

  // The greeting, the left-to-spend line, the on-pace streak and the review banner.
  const hour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone }).format(new Date()));
  const monthName = new Date(month + "T00:00:00Z").toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });
  const budgetSummary = monthSummary(budgets, { phase: "current", daysElapsed, daysInMonth });
  const dailyPace = totalBudgeted > 0 ? Math.floor(totalBudgeted / daysInMonth) : 0;
  const streak = onPaceDays(spendByDay, dailyPace, today, monthStart);
  const unreviewed = toReview?.count ?? 0;
  const [goal, introSeen, seen, safe, goalView] = await Promise.all([goalSummary(userId), goalsIntroSeen(userId), seenAnnouncements(userId), safeToSpendFor(userId), prefersGoalView(userId)]);
  // The goal view's accountability band (lib/goalLedger.ts). Only loaded for
  // the accounts that opted in, so the classic page costs nothing extra.
  const ledger = goalView ? await savingLedger(userId) : null;
  const netWorthDeltaLine = netWorthAtMonthStart != null ? `${netWorth >= netWorthAtMonthStart ? "+" : "−"}${formatCents(Math.abs(netWorth - netWorthAtMonthStart))} this month` : null;
  // The right-hand column: safe to spend over the on-pace card, at equal
  // heights; either alone fills it. With neither, Connections takes it.
  const showSafe = safe.cash.length > 0;
  // One daily figure on the page: the lower of what the budget and the cash allow.
  const allowance = spendAllowance(budgetSummary, safe, (c) => formatCents(c));
  const popLine = leftToSpendLine(budgetSummary, (c) => formatCents(c), { perDay: !showSafe });
  const popColumn = showSafe || dailyPace > 0;
  // One modal per visit, in the order they shipped: the goals intro, then
  // the forecast one.
  const goalsStepDone = introSeen || !!goal;
  const forecastSeen = seen.includes("forecast");

  return (
    <div className="ui-page flex flex-col gap-6">
      <PageHeader
        title={`${greetingFor(hour)} Here's ${monthName}.`}
        meta={[popLine, items.some((i) => i.lastSyncedAt) && <SyncFreshness key="sync" syncedAt={items.map((i) => i.lastSyncedAt)} />]}
        actions={
          brokenItems > 0 && (
            <Link href="/accounts" className="ui-btn inline-flex items-center gap-1.5 rounded-full border-2 border-[var(--ink)] bg-negative-subtle px-3 py-1 text-[13.5px] font-semibold text-negative">
              <AlertTriangle size={14} strokeWidth={2} aria-hidden="true" />
              {brokenItems} connection{brokenItems === 1 ? "" : "s"} need{brokenItems === 1 ? "s" : ""} you
            </Link>
          )
        }
      />

      {/* The goal view (lib/goalView.ts, the default): net worth leads with the
          goal attached, then why it is moving, then the record, then what
          this month is costing. Everything below Row 2 is shared. */}
      {goalView && (
        <>
          <GoalStand netWorth={netWorth} summary={goal} deltaLine={netWorthDeltaLine} today={today} style={reveal(0)} />
          {goal?.projection.pace != null ? (
            <PaceSplit summary={goal}>{showSafe && <SafeToSpendCard s={safe} allowance={allowance} />}</PaceSplit>
          ) : (
            // No goal, or no pace yet: what you can spend still shows, on its own.
            showSafe && <SafeToSpendCard s={safe} allowance={allowance} />
          )}
          {ledger && <SavingLedger months={ledger} neededPerMonth={goal ? monthlyNeed(goal.projection) : null} daysLeft={daysInMonth - daysElapsed + 1} />}
          <GoalCosts budgets={budgets} month={month} ctx={{ daysElapsed, daysInMonth }} neededPerMonth={goal?.projection.neededPerMonth ?? null} />
          <NetWorthRangeCard points={netWorthPoints} netWorth={netWorth} today={today} />
        </>
      )}

      {/* Row 1: hero net worth + connections health */}
      {!goalView && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch" style={reveal(0)}>
        <Card className="ui-hero lg:col-span-8 p-5 lg:p-7 flex flex-col gap-4 overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 sm:gap-12">
            <div className="flex flex-col gap-3">
              <span className="ui-label text-text-3">Net worth ({NET_WORTH_CURRENCY})</span>
              <span className="font-display text-[40px] lg:text-[56px] leading-none text-text tabular money">{formatCents(netWorth)}</span>
              <div className="flex flex-wrap items-center gap-2">
                {netWorthDelta && (
                  <span className={`text-xs font-medium ${netWorthDelta.direction === "up" ? "text-positive" : "text-negative"}`}>
                    {netWorthDelta.direction === "up" ? "▲" : "▼"} {netWorthDelta.pctLabel} vs last month
                  </span>
                )}
                <span className="text-[13.5px] text-text-3">
                  {accounts.length} account{accounts.length === 1 ? "" : "s"} across {items.length} institution{items.length === 1 ? "" : "s"}
                </span>
              </div>
            </div>
            <Link href="/accounts" className="text-brand text-[15px] flex-none">
              View accounts →
            </Link>
          </div>
          {/* Full-bleed: cancels the card's side and bottom padding so the
              area runs to the card's edges (overflow-hidden above clips it
              to the rounded corners), and flex-1 lets it grow into whatever
              height the row's taller card gives it. */}
          <div className="-mx-5 -mb-5 lg:-mx-7 lg:-mb-7 flex-1 min-h-[160px] flex">
            <NetWorthChart points={netWorthPoints} />
          </div>
        </Card>

        {popColumn && (
          <div className="lg:col-span-4 flex flex-col gap-4">
            {showSafe && <SafeToSpendCard s={safe} allowance={allowance} className="flex-1 basis-0" />}
            {dailyPace > 0 && (
              <OnPaceCard
                className="flex-1 basis-0"
                streak={streak}
                today={today}
                dailyPace={dailyPace}
                href={`/transactions?from=${monthStart}&to=${monthEnd}&kind=expense&transfer=0&excluded=0`}
              />
            )}
          </div>
        )}
        {!popColumn && (
        <Card className="lg:col-span-4 flex flex-col">
          <CardHeader title="Connections" />
          <div className="flex-1 flex flex-col gap-3 p-4">
            {items.slice(0, 4).map((item) => (
              <div key={item.id} className="flex items-center justify-between text-[13.5px]">
                <span className="text-text truncate">{item.institutionName ?? "Unknown"}</span>
                <span className={cn("inline-flex items-center gap-1.5", item.status === "healthy" ? "text-positive" : "text-negative")}>
                  {item.status === "healthy" && (
                    <span className="w-1.5 h-1.5 rounded-full bg-positive flex-none" />
                  )}
                  {item.status === "healthy" ? "Healthy" : "Needs attention"}
                </span>
              </div>
            ))}
            <Link href="/accounts" className="text-brand text-[13.5px] mt-auto">
              Manage connections →
            </Link>
          </div>
        </Card>
        )}
      </div>
      )}

      {/* Row 2: stat tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" style={reveal(1)}>
        <StatTile
          label="Spent this month"
          value={formatCents(thisMonth.spend)}
          delta={spendDelta ? { ...spendDelta, goodDirection: "down", comparisonLabel: "vs last month" } : undefined}
          secondary={totalBudgeted > 0 ? `${formatCents(budgetSummary.spent)} of ${formatCents(totalBudgeted)} budget` : "Projected " + formatCents(projectedSpend)}
          href={`/transactions?from=${monthStart}&to=${monthEnd}&kind=expense&transfer=0&excluded=0`}
        />
        <StatTile
          label="Income this month"
          value={<span className="money">{formatCents(thisMonth.income)}</span>}
          delta={incomeDelta ? { ...incomeDelta, goodDirection: "up", comparisonLabel: "vs last month" } : undefined}
          href={`/transactions?from=${monthStart}&to=${monthEnd}&kind=income&transfer=0&excluded=0`}
        />
        <StatTile
          label="Investments"
          value={holdings.length > 0 ? <span className="money">{formatCents(investmentsTotal)}</span> : "—"}
          secondary={holdings.length > 0 ? "Portfolio value" : "No investments connected"}
          href="/investments"
        />
        <StatTile
          label="Credit utilization"
          value={utilization.utilization != null ? formatPercent(utilization.utilization) : "—"}
          secondary={
            cards.length === 0
              ? "No cards connected"
              : utilization.excludedCount > 0
                ? `${utilization.excludedCount} card${utilization.excludedCount === 1 ? "" : "s"} excluded (no limit reported)`
                : `${formatCents(utilization.totalBalance)} of ${formatCents(utilization.totalLimit)}`
          }
          href="/cards"
        />
      </div>

      {/* Same staggered entrance as the sections around them (reveal). */}
      {unreviewed > 0 && <TallyUpBanner count={unreviewed} style={reveal(2)} />}
      {featuredReviewYear(today) != null && <YearReviewBanner year={featuredReviewYear(today)!} style={reveal(2)} />}

      {/* The year-end goal (lib/goals.ts), or a prompt to set one */}
      {!goalView && <GoalCard summary={goal} today={today} style={reveal(2)} />}
      {/* Once per account, and not once a goal exists */}
      <GoalIntroModal show={!introSeen && !goal} />
      <ForecastIntroModal show={!forecastSeen && goalsStepDone} />

      {/* Cash flow trend */}
      <Card style={reveal(3)}>
        <CardHeader title="Cash flow" meta={cashFlowMeta} />
        <div className="p-4 [--bleed:16px]">
          <CashFlowChart months={cashFlowMonths} />
        </div>
      </Card>

      {/* Row 3: budget + where it went */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch" style={reveal(4)}>
        <Card className="lg:col-span-7 h-full">
          <CardHeader title="Budget this month" action={<Link href="/budgets" className="text-brand text-[13.5px]">Manage →</Link>} />
          <BudgetMeterList budgets={budgets} from={monthStart} to={monthEnd} daysElapsed={daysElapsed} daysInMonth={daysInMonth} />
        </Card>
        <Card className="lg:col-span-5 h-full">
          <CardHeader title="Where it went" />
          <CategorySpendBar
            rows={breakdown.map((b) => ({ ...b, href: `/transactions?category=${b.key}&from=${monthStart}&to=${monthEnd}&transfer=0&excluded=0` }))}
          />
        </Card>
      </div>

      {/* Recent activity. What's coming lives on Forecast, reached from Safe to spend. */}
      <div style={reveal(5)}>
        <Card>
          <CardHeader title="Recent activity" action={<Link href="/transactions" className="text-brand text-[13.5px]">View all →</Link>} />
          <div className="flex flex-col">
            {recentTx.map((t) => (
              <div key={t.id} className="flex items-center gap-3 px-4 py-2.5 border-b border-border last:border-b-0">
                <CategoryAvatar
                  categoryName={t.categoryId ? (categoryById.get(t.categoryId)?.name ?? null) : null}
                  pfcDetailed={t.pfcDetailed}
                  colorSlot={t.categoryId ? (categoryById.get(t.categoryId)?.colorSlot ?? null) : null}
                  isTransfer={t.isTransfer}
                  uncategorized={!t.categoryId && !t.isTransfer}
                  size={28}
                />
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="text-[15px] text-text truncate">{t.merchantName ?? t.name}</span>
                  {t.isPending && <span className="text-[12px] text-text-3 flex-none">pending</span>}
                </div>
                <span className="font-mono text-xs text-text-3 tabular flex-none w-20 text-right whitespace-nowrap">{relativeDate(t.postedDate, today)}</span>
                <span className={`text-[15px] tabular flex-none w-24 text-right ${t.amount > 0 ? "text-positive" : "text-text"}`}>
                  {formatCents(t.amount, { signed: true })}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
