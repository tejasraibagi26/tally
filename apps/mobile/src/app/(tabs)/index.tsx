import { useRef, useState } from "react";
import { View, Text, ScrollView, Pressable, RefreshControl } from "react-native";
import { useLocalSearchParams, useScrollToTop, type Href } from "expo-router";
import { useRouter } from "@/lib/useAppRouter";
import { Ellipsis, Eye, EyeOff } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/Card";
import { NativeIconButton } from "@/components/ui/NativeIconButton";
import { budgetRunway } from "@tally/core/budgetRunway";
import { budgetStatus } from "@tally/core/budgetStatus";
import type { GoalCost } from "@tally/core/goalCost";
import type { BudgetLine } from "@/lib/queries/budgets";
import { MeterBar } from "@/components/ui/MeterBar";
import { StatusBarFade } from "@/components/ui/StatusBarFade";
import { useAccounts } from "@/lib/queries/accounts";
import { TabHeader, SyncFreshness, hasSynced } from "@/components/ui/TabHeader";
import { useOverview, useNetWorthTrend } from "@/lib/queries/overview";
import { useTransactions } from "@/lib/queries/transactions";
import { useCashFlowTrend } from "@/lib/queries/cashflow";
import { useLiabilities } from "@/lib/queries/liabilities";
import { useHoldings } from "@/lib/queries/investments";
import { useCategoryBreakdown } from "@/lib/queries/spendBreakdown";
import { CategorySpendBar } from "@/components/charts/CategorySpendBar";
import { NetWorthHero } from "@/components/overview/NetWorthHero";
import { BankAlerts, ReviewPrompt } from "@/components/overview/AttentionStack";
import { MonthCard } from "@/components/overview/MonthCard";
import { StatPair } from "@/components/overview/StatPair";
import { RecentList } from "@/components/overview/RecentList";
import { usePrivacy } from "@/lib/PrivacyContext";
import { useTabBarBottomClearance } from "@/lib/useTabBarBottomClearance";
import { highCardCount, rankBudgets } from "@tally/core/overviewView";
import { useThemeColors } from "@/theme/useThemeColors";
import { useRF } from "@/theme/responsiveFont";
import { HeroSurface } from "@/components/overview/PopOverview";
import { SpendCard } from "@/components/overview/SafeToSpend";
import { useSafeToSpend } from "@/lib/queries/safeToSpend";
import { GoalCard } from "@/components/overview/GoalCard";
import { GoalIntroDialog } from "@/components/overview/GoalIntroDialog";
import { ForecastIntroDialog } from "@/components/forecast/ForecastIntroDialog";
import { useAccountProfile } from "@/lib/queries/account";
import { GoalStand } from "@/components/goalview/GoalStand";
import { useGoal } from "@/lib/queries/goals";
import { monthLastDay } from "@tally/core/budgetMath";
import { monthSummary } from "@tally/core/budgetView";
import { spendAllowance } from "@tally/core/spendAllowance";
import { NotLoaded } from "@/components/ui/NotLoaded";
import { Skeleton, SkeletonList } from "@/components/ui/Skeleton";
import { greetingFor, leftToSpendLine } from "@tally/core/popView";
import { featuredReviewYear } from "@tally/core/yearReview";
import { formatCents } from "@tally/core/money";
import { GoalHome } from "@/components/calm/GoalHome";
import { useCalmLook } from "@/lib/look";
import { todayISO } from "@/lib/today";
import { useTabBarScroll } from "@/lib/tabBarScroll";

// Only the bar's tone is used here; the goal cost is the Budgets tab's to show.
const NO_GOAL_COST: GoalCost = { kind: "none", days: 0, projectedDays: null, label: null, note: null };

export default function HomeScreen() {
  return useCalmLook() ? <GoalHome /> : <OverviewScreen />;
}

// MOBILE_DESIGN.md §5.2 -- banks that need a tap, where you stand (the goal
// view's card, or net worth unboxed on the canvas), "You can spend", the
// review backlog, "This month", "Budget this month" (the three most-used),
// "Recent activity" and "Where it went."
function OverviewScreen() {
  // Tapping the already-focused tab scrolls back to the top.
  const scrollRef = useRef<ScrollView>(null);
  useScrollToTop(scrollRef);
  const tabBarScroll = useTabBarScroll();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tabBarClearance = useTabBarBottomClearance();
  const queryClient = useQueryClient();
  const colors = useThemeColors();
  const rf = useRF();
  const goal = useGoal();
  const safe = useSafeToSpend();
  // ?safe=1 from an alert email (via the web's /open and +native-intent) opens the breakdown.
  const params = useLocalSearchParams<{ safe?: string }>();
  const profile = useAccountProfile();
  // One account setting, shared with web (users.classic_overview_at).
  const goalView = profile.data?.goalView ?? true;
  // The forecast intro waits for the goals step to be settled, so only one
  // dialog ever appears per visit.
  const goalsStepDone = goal.data != null ? goal.data.goal != null || goal.data.introSeen !== false : false;
  const accounts = useAccounts();
  const overview = useOverview();
  const trend = useNetWorthTrend();
  const recent = useTransactions();
  const cashFlow = useCashFlowTrend(2);
  const liabilities = useLiabilities();
  const holdings = useHoldings();
  const breakdown = useCategoryBreakdown();
  const { hidden, toggle: togglePrivacy } = usePrivacy();
  // True while a finger is on the net worth chart: locks the outer ScrollView
  // (its scrollEnabled prop below) so a vertical wobble mid-drag can't hand
  // the touch to the scroll view instead of the chart.
  const [isScrubbingChart, setIsScrubbingChart] = useState(false);

  const netCents = accounts.data?.totals.net ?? 0;
  // "+$1,818 this month" under the goal view's hero: today against the last
  // snapshot on or before the start of this month.
  const netWorthDeltaLine = (() => {
    const points = trend.data?.points ?? [];
    if (points.length === 0) return null;
    const monthStart = `${todayISO().slice(0, 8)}01`;
    const prior = [...points].reverse().find((pt) => pt.asOfDate < monthStart);
    if (!prior) return null;
    const delta = netCents - prior.net;
    return `${delta >= 0 ? "+" : "−"}${formatCents(Math.abs(delta))} this month`;
  })();

  const recentItems = recent.data?.pages[0]?.items.slice(0, 5) ?? [];
  const topBudgets = rankBudgets(overview.data?.budgets.categories ?? [], 3);

  // The verdict the Budgets tab gives the same budget.
  function toneOf(b: BudgetLine) {
    const input = { available: b.amount + b.rolloverFromPrior, spend: b.spend };
    const runway = budgetRunway({ ...input, isFixedAmount: b.isFixedAmount }, { daysElapsed: now.getDate(), daysInMonth }, formatCents);
    return budgetStatus({ ...input, month: monthStart }, runway, NO_GOAL_COST, formatCents).tone;
  }

  const months = cashFlow.data?.months ?? [];
  const currentMonth = months[months.length - 1];
  const priorMonth = months.length > 1 ? months[months.length - 2] : undefined;

  const investmentsCents = holdings.data && holdings.data.holdings.length > 0 ? holdings.data.value : null;
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();

  const monthName = now.toLocaleDateString("en-US", { month: "long" });
  const monthStart = `${todayISO().slice(0, 8)}01`;
  const thisMonth = { from: monthStart, to: monthLastDay(monthStart) };
  const budgetSummary = overview.data ? monthSummary(overview.data.budgets.categories, { phase: "current", daysElapsed: now.getDate(), daysInMonth }) : null;
  const canSpend = spendAllowance(budgetSummary, safe.data ?? null, (c) => formatCents(c)) != null;
  const spendLoading = !canSpend && (safe.isLoading || overview.isLoading);
  // The goal view opens straight on the goal, so its title is one word; the
  // classic overview keeps the greeting. What's left a day is the "You can
  // spend" card's to say.
  const popTitle = goalView ? monthName : greetingFor(now.getHours());
  const popLine = budgetSummary ? leftToSpendLine(budgetSummary, (c) => formatCents(c), { perDay: false }) : null;
  // First open with nothing saved and no answer: one message instead of a page of empty cards.
  const nothingLoaded = accounts.isError && !accounts.data && overview.isError && !overview.data;

  const refreshing = accounts.isFetching || overview.isFetching || trend.isFetching;
  function onRefresh() {
    queryClient.invalidateQueries({ queryKey: ["accounts"] });
    queryClient.invalidateQueries({ queryKey: ["overview"] });
    queryClient.invalidateQueries({ queryKey: ["networth-trend"] });
    queryClient.invalidateQueries({ queryKey: ["transactions"] });
    queryClient.invalidateQueries({ queryKey: ["cashflow"] });
    queryClient.invalidateQueries({ queryKey: ["liabilities"] });
    queryClient.invalidateQueries({ queryKey: ["investments"] });
    queryClient.invalidateQueries({ queryKey: ["category-breakdown"] });
    queryClient.invalidateQueries({ queryKey: ["goal"] });
    queryClient.invalidateQueries({ queryKey: ["safe-to-spend"] });
  }

  return (
    <View className="flex-1 bg-canvas">
      <ScrollView
        ref={scrollRef}
        {...tabBarScroll}
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 28 + tabBarClearance }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />}
        // A finger landing on the chart still has to win the touch responder
        // race against this ScrollView's own pan gesture -- without this,
        // that race is what made scrubbing feel unreliable (a vertical
        // wobble mid-drag could hand the touch to the scroll view instead
        // of the chart). scrollEnabled is flipped off at onPanResponderGrant
        // (NetWorthHero's PanResponder) and back on at release/terminate,
        // removing the ScrollView from contention entirely for the
        // duration of a scrub instead of relying on gesture arbitration.
        scrollEnabled={!isScrubbingChart}
      >
        <View className="px-5 pb-1">
          {/* Year in review, in January only, for the year that just ended (a review covers whole years). */}
          {(() => {
            const year = featuredReviewYear(todayISO());
            if (year == null) return null;
            return (
              <Pressable
                onPress={() => router.push(`/year-in-review?year=${year}` as Href)}
                className="flex-row items-center gap-2.5 rounded-full mb-3 active:opacity-90"
                style={{ backgroundColor: colors.marigold ?? colors["warning-subtle"], paddingVertical: 7, paddingLeft: 14, paddingRight: 7 }}
                accessibilityRole="button"
                accessibilityLabel={`Your ${year} in review is ready`}
              >
                <Text className="font-display" style={{ fontSize: rf(18), color: colors["on-marigold"] ?? colors.text }}>&apos;{String(year).slice(2)}</Text>
                <Text className="font-ui-semibold flex-1" style={{ fontSize: rf(14), color: colors["on-marigold"] ?? colors.text }} numberOfLines={1}>
                  Your {year} in review is ready
                </Text>
                <View className="rounded-full px-3 py-1" style={{ backgroundColor: colors["on-marigold"] ?? colors.text }}>
                  <Text className="font-ui-semibold" style={{ fontSize: rf(13), color: colors.marigold ?? colors.canvas }}>See it</Text>
                </View>
              </Pressable>
            );
          })()}
          <TabHeader
            title={popTitle}
            meta={[
              popLine,
              hasSynced(accounts.data?.institutions.map((i) => i.lastSyncedAt) ?? []) && <SyncFreshness key="sync" syncedAt={accounts.data?.institutions.map((i) => i.lastSyncedAt) ?? []} />,
            ]}
            actions={
              <>
                <NativeIconButton icon={hidden ? EyeOff : Eye} label={hidden ? "Show amounts" : "Hide amounts"} onPress={togglePrivacy} />
                <NativeIconButton icon={Ellipsis} iconSize={22} label="More" onPress={() => router.push("/more")} />
              </>
            }
          />
        </View>

      {nothingLoaded ? (
        <View className="px-5 pt-3">
          <NotLoaded onRetry={onRefresh} />
        </View>
      ) : (
      <View className="gap-7 px-5 pt-3">
        <BankAlerts institutions={accounts.data?.institutions ?? []} />

        {/* Where you stand, what you can spend and what wants a tap read as one
            group: gap-3.5 between them, gap-7 only around the group. */}
        <View className="gap-3.5">
          {goalView ? (
            accounts.data ? (
              <GoalStand netWorth={netCents} summary={goal.data} deltaLine={netWorthDeltaLine} />
            ) : (
              <Skeleton style={{ height: 210, borderRadius: 12 }} />
            )
          ) : (
            // Unboxed, straight on the canvas, per MOBILE_DESIGN.md.
            <HeroSurface>
              <NetWorthHero netCents={netCents} points={trend.data?.points ?? []} loading={!accounts.data} onScrubChange={setIsScrubbingChart} />
            </HeroSurface>
          )}
          {canSpend ? (
            <SpendCard budget={budgetSummary} s={safe.data ?? null} initiallyOpen={params.safe === "1"} />
          ) : (
            spendLoading && <Skeleton style={{ height: 132, borderRadius: 12 }} />
          )}
          {!goalView && (goal.isLoading ? <Skeleton style={{ height: 150, borderRadius: 12 }} /> : <GoalCard summary={goal.data} />)}
          <ReviewPrompt unreviewed={recent.data?.pages[0]?.summary?.unreviewed ?? 0} />
        </View>

        {/* This month, one card: spend against budget, income, saved, then Investments
            and Credit used as its last row. If the month can't load the pair stands alone. */}
        {cashFlow.isLoading ? (
          <Skeleton style={{ height: 290, borderRadius: 12 }} />
        ) : currentMonth ? (
          <MonthCard
            spend={currentMonth.spend}
            income={currentMonth.income}
            priorIncome={priorMonth?.income}
            budgets={budgetSummary}
            daysElapsed={now.getDate()}
            daysInMonth={daysInMonth}
            footer={<StatPair inCard investmentsCents={investmentsCents} credit={liabilities.data?.utilization ?? null} highCards={highCardCount(liabilities.data?.cards ?? [])} />}
          />
        ) : (
          <StatPair investmentsCents={investmentsCents} credit={liabilities.data?.utilization ?? null} highCards={highCardCount(liabilities.data?.cards ?? [])} />
        )}

        {/* The goal view's one chart; the classic overview leads with it. How the pace splits and what was saved each month live on Goals. */}
        {goalView && (
          <Card className="p-4">
            <NetWorthHero variant="card" netCents={netCents} points={trend.data?.points ?? []} loading={!accounts.data} onScrubChange={setIsScrubbingChart} />
          </Card>
        )}

        {/* Budget this month */}
        {topBudgets.length > 0 && (
          <View className="gap-4">
            <View className="flex-row items-center justify-between">
              <Text className="font-ui-semibold text-text" style={{ fontSize: rf(18) }} accessibilityRole="header">Budget this month</Text>
              <Pressable onPress={() => router.push("/(tabs)/budgets")} hitSlop={12} accessibilityRole="button" accessibilityLabel="View all budgets">
                <Text className="font-ui-semibold text-brand" style={{ fontSize: rf(14) }}>View all</Text>
              </Pressable>
            </View>
            <Card className="p-5 gap-5">
              {topBudgets.map((b) => (
                <MeterBar key={b.categoryId} label={b.categoryName} colorSlot={b.colorSlot ?? b.categoryColorSlot} tone={toneOf(b)} spentCents={b.spend} budgetCents={b.amount + b.rolloverFromPrior} mask={false} />
              ))}
            </Card>
          </View>
        )}

        {/* Recent activity */}
        {recent.isLoading ? <SkeletonList rows={4} /> : <RecentList items={recentItems} />}

        {/* Where it went -- analysis rather than action, so it closes the screen.
            The goal view leaves it out when "Budget this month" already says it. */}
        {(breakdown.data?.rows.length ?? 0) > 0 && !(goalView && topBudgets.length > 0) && (
          <View className="gap-4">
            <View className="flex-row items-center justify-between">
              <Text className="font-ui-semibold text-text" style={{ fontSize: rf(18) }} accessibilityRole="header">Where it went</Text>
              <Pressable onPress={() => router.push({ pathname: "/(tabs)/transactions", params: thisMonth })} hitSlop={12} accessibilityRole="button" accessibilityLabel="View all of this month's spending">
                <Text className="font-ui-semibold text-brand" style={{ fontSize: rf(14) }}>View all</Text>
              </Pressable>
            </View>
            <Card className="p-5">
              <CategorySpendBar rows={breakdown.data!.rows} onPressRow={(row) => router.push({ pathname: "/(tabs)/transactions", params: { category: row.key, ...thisMonth } })} />
            </Card>
          </View>
        )}
      </View>
      )}
      </ScrollView>
      <StatusBarFade />
      {profile.data && <GoalIntroDialog summary={goal.data} />}
      {/* Second in the chain: after the goals intro. */}
      <ForecastIntroDialog profile={profile.data} show={goalsStepDone} />
    </View>
  );
}
