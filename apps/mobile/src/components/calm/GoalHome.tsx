import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View, type ScrollView } from "react-native";
import { useLocalSearchParams, type Href } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { formatCents } from "@tally/core/money";
import { monthLastDay, shiftMonth } from "@tally/core/budgetMath";
import { monthSummary } from "@tally/core/budgetView";
import { budgetsToShow, monthFacts, type MonthFact } from "@tally/core/homeView";
import { spendAllowance } from "@tally/core/spendAllowance";
import { isActiveCut, isPlannedCut, savingIdeas, type CategoryMonths } from "@tally/core/spendingRoom";
import { featuredReviewYear } from "@tally/core/yearReview";
import { BankAlerts } from "@/components/overview/AttentionStack";
import { SafeToSpendSheet } from "@/components/overview/SafeToSpend";
import { NotLoaded } from "@/components/ui/NotLoaded";
import { Skeleton } from "@/components/ui/Skeleton";
import { SyncFreshness } from "@/components/ui/TabHeader";
import { useAccounts } from "@/lib/queries/accounts";
import { currentMonthParam, useBudgets } from "@/lib/queries/budgets";
import { useGoalPath, useSpendingRoom } from "@/lib/queries/calm";
import { useCashFlowTrend } from "@/lib/queries/cashflow";
import { useForecast } from "@/lib/queries/forecast";
import { useGoal } from "@/lib/queries/goals";
import { useSafeToSpend } from "@/lib/queries/safeToSpend";
import { todayISO } from "@/lib/today";
import { useRouter } from "@/lib/useAppRouter";
import { useThemeColors } from "@/theme/useThemeColors";
import { tight, useRF } from "@/theme/responsiveFont";
import { GoalCard } from "./GoalCard";
import { Events, Latest } from "./lists";
import { CategoryMark, Mark, useCategoryColor } from "./tone";
import { CalmPage, Label, Meter, More, Note, Notice, Panel, Row, Strong, Sub, longDay, monthName, shortDay, usePrivateCents } from "./ui";

const SHOWN = 5;
const SOURCES = ["goal-path", "goal", "spending-room", "budgets", "cashflow", "safe-to-spend", "forecast", "accounts", "transactions"];

/**
 * The new look's home, web's GoalHome: the goal, this month, budgets, what's
 * coming, where you could save and the latest. Every figure has a plain
 * label and one thing to compare it with.
 */
export function GoalHome() {
  const queryClient = useQueryClient();
  const path = useGoalPath();
  const goal = useGoal();
  const accounts = useAccounts();
  const categories = useSpendingRoom();
  const forecast = useForecast(30);
  const [refreshing, setRefreshing] = useState(false);
  const today = todayISO();
  const month = `${today.slice(0, 7)}-01`;
  const reviewYear = featuredReviewYear(today);
  const institutions = accounts.data?.institutions ?? [];

  // ?save=1, from the goal's "Save more a month", opens on where it could come from.
  const scroll = useRef<ScrollView>(null);
  const [saveY, setSaveY] = useState<number | null>(null);
  const { save } = useLocalSearchParams<{ save?: string }>();
  const router = useRouter();
  useEffect(() => {
    if (save !== "1" || saveY == null) return;
    scroll.current?.scrollTo({ y: Math.max(0, saveY - 70), animated: true });
    router.setParams({ save: undefined });
  }, [save, saveY, router]);

  async function refresh() {
    setRefreshing(true);
    await Promise.all(SOURCES.map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
    setRefreshing(false);
  }

  return (
    <CalmPage
      title={monthName(today)}
      meta={
        <>
          <Note className="">{longDay(today)}</Note>
          <SyncFreshness syncedAt={institutions.map((i) => i.lastSyncedAt)} />
        </>
      }
      scrollRef={scroll}
      refreshing={refreshing}
      onRefresh={refresh}
    >
      <BankAlerts institutions={institutions} />
      {reviewYear != null && <Notice href={`/year-in-review?year=${reviewYear}`} action="See it" lead={<Mark icon="calendar-check" hue="green" />}>{`Your ${reviewYear} in review is ready`}</Notice>}
      {path.data ? (
        <GoalCard path={path.data} summary={goal.data} title="Your goal" action={path.data.aim && <More href="/goals">See the plan</More>} />
      ) : path.isError ? (
        <NotLoaded onRetry={refresh} />
      ) : (
        <Skeleton style={{ height: 430, borderRadius: 20 }} />
      )}
      <ThisMonth today={today} />
      {categories.data && <Budgets rows={categories.data} />}
      {forecast.data && (
        <Panel title="Coming up" action={<More href="/subscriptions">All bills</More>}>
          {forecast.data.events.length > 0 ? <Events events={forecast.data.events.slice(0, SHOWN)} /> : <Note className="mt-2">Nothing due in the next 30 days.</Note>}
        </Panel>
      )}
      {categories.data && (
        <View onLayout={(e) => setSaveY(e.nativeEvent.layout.y)}>
          <SavePanel rows={categories.data} month={month} />
        </View>
      )}
      <Latest today={today} />
    </CalmPage>
  );
}

function ThisMonth({ today }: { today: string }) {
  const budgets = useBudgets(currentMonthParam());
  const cash = useCashFlowTrend(6);
  const safe = useSafeToSpend();
  // ?safe=1 from an alert email (via the web's /open and +native-intent) opens the breakdown.
  const params = useLocalSearchParams<{ safe?: string }>();
  const [open, setOpen] = useState(params.safe === "1");
  const now = cash.data?.months.at(-1);
  if (!now) return cash.isError ? null : <Skeleton style={{ height: 210, borderRadius: 20 }} />;
  const summary = budgets.data ? monthSummary(budgets.data.budgets, { phase: "current", daysElapsed: Number(today.slice(8)), daysInMonth: Number(monthLastDay(today).slice(8)) }) : null;
  const facts = monthFacts(
    { spent: now.spend, income: now.income, budget: summary, allowance: spendAllowance(summary, safe.data ?? null, (c) => formatCents(c)), payday: safe.data?.payday ?? null },
    (c) => formatCents(c),
  );
  const breakdown = safe.data && safe.data.cash.length > 0 ? safe.data : null;
  return (
    <Panel title="This month" action={<More href="/(tabs)/spending">Spending</More>}>
      <View className="flex-row flex-wrap mt-3" style={{ rowGap: 18 }}>
        {facts.map((f) => <MonthTile key={f.key} fact={f} onPress={f.key === "perDay" && breakdown ? () => setOpen(true) : undefined} />)}
      </View>
      {breakdown && <SafeToSpendSheet s={open ? breakdown : null} onClose={() => setOpen(false)} forecastLink />}
    </Panel>
  );
}

/** Two to a row. "You can spend" opens how it's worked out. */
function MonthTile({ fact: f, onPress }: { fact: MonthFact; onPress?: () => void }) {
  const rf = useRF();
  const money = usePrivateCents();
  const amount = f.key === "income" ? money(f.cents) : formatCents(f.cents);
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessible accessibilityRole={onPress ? "button" : undefined} accessibilityLabel={`${f.label}, ${amount}, ${f.note}`} accessibilityHint={onPress ? "Shows how it’s worked out" : undefined} className="active:opacity-60" style={{ width: "50%", paddingRight: 10 }}>
      <Label>{f.label}</Label>
      <Text className={`font-display ${f.over ? "text-negative" : "text-text"}`} numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: rf(23), lineHeight: rf(30), letterSpacing: tight(23), fontVariant: ["tabular-nums"] }}>{amount}</Text>
      <Label>{f.note}</Label>
    </Pressable>
  );
}

function Budgets({ rows }: { rows: CategoryMonths[] }) {
  const shown = budgetsToShow(rows);
  return (
    <Panel title="Budgets" action={<More href="/budgets">{shown.length > SHOWN ? `All ${shown.length} budgets` : shown.length > 0 ? "Budgets" : "Set budgets"}</More>}>
      {shown.length === 0 && <Note className="mt-2">Set a budget to see what’s left as the month goes.</Note>}
      {shown.slice(0, SHOWN).map((r, i) => <BudgetRow key={r.id} row={r} first={i === 0} />)}
    </Panel>
  );
}

function BudgetRow({ row: r, first }: { row: CategoryMonths & { budget: number }; first: boolean }) {
  const router = useRouter();
  const colors = useThemeColors();
  const rf = useRF();
  const color = useCategoryColor()(r.id);
  const over = r.spent > r.budget;
  const left = `${formatCents(Math.abs(r.budget - r.spent))} ${over ? "over" : "left"}`;
  const of = `${formatCents(r.spent)} of ${formatCents(r.budget)}`;
  return (
    <Pressable onPress={() => router.push(`/category/${r.id}` as Href)} accessibilityRole="button" accessibilityLabel={`${r.name}, ${left}, ${of}`} className="flex-row items-center gap-3 py-3 active:opacity-60" style={{ borderTopWidth: first ? 0 : 1, borderTopColor: colors.border }}>
      <CategoryMark id={r.id} name={r.name} />
      <View className="flex-1 gap-1.5">
        <View className="flex-row justify-between gap-3">
          <Text className="font-ui-medium text-text flex-1" style={{ fontSize: rf(16) }}>{r.name}</Text>
          <Text className={`font-ui-semibold ${over ? "text-negative" : "text-text"}`} style={{ fontSize: rf(16), letterSpacing: tight(16), fontVariant: ["tabular-nums"] }}>{left}</Text>
        </View>
        <Meter parts={[r.spent]} of={r.budget} color={over ? colors.negative : color} />
        <Label>{of}</Label>
      </View>
    </Pressable>
  );
}

function SavePanel({ rows, month }: { rows: CategoryMonths[]; month: string }) {
  const ideas = savingIdeas(rows).slice(0, 4);
  const changes = rows.filter((c) => isPlannedCut(c) || isActiveCut(c));
  const rowOf = (c: CategoryMonths, i: number) => ({ plain: true, first: i === 0, href: `/category/${c.id}`, lead: <CategoryMark id={c.id} name={c.name} />, name: c.name });
  return (
    <Panel title="Where you could save">
      {ideas.length > 0 ? (
        <>
          <Note className="mt-4 mb-1"><Strong size={22}>{formatCents(ideas.reduce((s, c) => s + c.room.room, 0))}</Strong> a month, if you matched your cheapest month</Note>
          {ideas.map((c, i) => <Row key={c.id} {...rowOf(c, i)} note={`Usually ${formatCents(c.room.usual)}\nCheapest ${formatCents(c.room.low)}`} amount={formatCents(c.room.room)} />)}
        </>
      ) : (
        <Note className="mt-2">{rows.some((c) => c.room) ? "Nothing stands out. Your spending is close to your cheapest months." : "After three full months of spending, Tally can compare each month with your cheapest."}</Note>
      )}
      {changes.length > 0 && (
        <>
          <Sub>Changes you’ve made</Sub>
          {changes.map((c, i) => {
            const left = (c.budget ?? 0) - c.spent;
            return isPlannedCut(c) ? (
              <Row key={c.id} {...rowOf(c, i)} note={`${formatCents(c.amounts.next!)} from ${shortDay(shiftMonth(month, 1))}`} amount="Planned" />
            ) : (
              <Row key={c.id} {...rowOf(c, i)} note={`${formatCents(c.spent)} of ${formatCents(c.budget ?? 0)}`} amount={`${formatCents(Math.abs(left))} ${left < 0 ? "over" : "left"}`} />
            );
          })}
        </>
      )}
    </Panel>
  );
}
