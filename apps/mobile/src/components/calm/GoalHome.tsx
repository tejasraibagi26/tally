import { useState } from "react";
import { Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { formatCents } from "@tally/core/money";
import { goalDaysLeft, isNearDeadline, monthlyNeed } from "@tally/core/goalMath";
import { arrivalDate, checkpoints, dateMove, timeliness } from "@tally/core/goalPath";
import { isActiveCut, isPlannedCut, plannedSaving, savingIdeas, type CategoryMonths } from "@tally/core/spendingRoom";
import { monthLastDay, shiftMonth } from "@tally/core/budgetMath";
import { monthSummary } from "@tally/core/budgetView";
import { spendAllowance } from "@tally/core/spendAllowance";
import { featuredReviewYear } from "@tally/core/yearReview";
import { BankAlerts } from "@/components/overview/AttentionStack";
import { GoalReached } from "@/components/overview/GoalReached";
import { SafeToSpendSheet } from "@/components/overview/SafeToSpend";
import { Card } from "@/components/ui/Card";
import { NotLoaded } from "@/components/ui/NotLoaded";
import { PillButton } from "@/components/ui/PillButton";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAccounts } from "@/lib/queries/accounts";
import { currentMonthParam, useBudgets } from "@/lib/queries/budgets";
import { useGoalPath, useSpendingRoom, type GoalPath } from "@/lib/queries/calm";
import { useForecast } from "@/lib/queries/forecast";
import { useGoal, type GoalSummary } from "@/lib/queries/goals";
import { useSafeToSpend } from "@/lib/queries/safeToSpend";
import { todayISO } from "@/lib/today";
import { useRouter } from "@/lib/useAppRouter";
import { useThemeColors } from "@/theme/useThemeColors";
import { tight, useRF } from "@/theme/responsiveFont";
import { SixMonths } from "./MonthBars";
import { PathChart } from "./PathChart";
import { CategoryMark, EventMark, Mark, useCategoryColor } from "./tone";
import { CalmPage, Lead, Line, Meter, More, Note, Notice, Panel, Row, Strong, Sub, monthName, monthYear, shortDay, shortMonth, shortMonthYear, usePrivateCents } from "./ui";

const SOURCES = ["goal-path", "goal", "spending-room", "budgets", "safe-to-spend", "forecast", "accounts"];

/** The new look's home, web's GoalHome: when you'll reach the goal, this month, the last six, and where you could save. */
export function GoalHome() {
  const queryClient = useQueryClient();
  const path = useGoalPath();
  const goal = useGoal();
  const accounts = useAccounts();
  const categories = useSpendingRoom();
  const [refreshing, setRefreshing] = useState(false);
  const reviewYear = featuredReviewYear(todayISO());

  async function refresh() {
    setRefreshing(true);
    await Promise.all(SOURCES.map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
    setRefreshing(false);
  }

  return (
    <CalmPage title="Goal" refreshing={refreshing} onRefresh={refresh}>
      <BankAlerts institutions={accounts.data?.institutions ?? []} />
      {reviewYear != null && <Notice href={`/year-in-review?year=${reviewYear}`} action="See it" lead={<Mark icon="calendar-check" hue="green" />}>{`Your ${reviewYear} in review is ready`}</Notice>}
      {path.data ? (
        <>
          <Card className="p-5"><Heading path={path.data} summary={goal.data} planned={plannedSaving(categories.data ?? [])} /></Card>
          <ThisMonth path={path.data} />
          <LastSix path={path.data} />
          {categories.data && <SavePanel rows={categories.data} month={`${path.data.today.slice(0, 7)}-01`} />}
        </>
      ) : path.isError ? (
        <NotLoaded onRetry={refresh} />
      ) : (
        <>
          <Skeleton style={{ height: 430, borderRadius: 20 }} />
          <Skeleton style={{ height: 260, borderRadius: 20 }} />
        </>
      )}
    </CalmPage>
  );
}

function Heading({ path, summary, planned }: { path: GoalPath; summary?: GoalSummary; planned: number }) {
  const router = useRouter();
  const rf = useRF();
  const colors = useThemeColors();
  const money = usePrivateCents();
  const { aim, move, today } = path;
  const say = (text: string) => <Text className="font-display text-text mt-1" style={{ fontSize: rf(30), lineHeight: rf(36), letterSpacing: -0.7 }} accessibilityRole="header">{text}</Text>;

  if (!aim) {
    return (
      <>
        {say("Where do you want to get to?")}
        <Note className="mt-2 mb-4">Pick an amount and a date. Tally works out when you&apos;ll get there, and what would get you there sooner.</Note>
        <PillButton label="Set your goal" onPress={() => router.push("/goals")} />
      </>
    );
  }
  const { goal, p, arrives } = aim;
  if (p.status === "reached" && summary?.goal && summary.projection) {
    return (
      <>
        {say("You reached your goal.")}
        <View className="mt-4"><GoalReached summary={summary} /></View>
      </>
    );
  }

  const withPlan = planned > 0 ? arrivalDate(today, p.current, goal.targetCents, (p.pace ?? 0) + planned) : null;
  const planMove = withPlan && arrives ? dateMove(arrives, withPlan) : null;
  const stop = checkpoints(p.current, goal.targetCents)[0];
  const reachStop = stop != null ? arrivalDate(today, p.current, stop, p.pace) : null;
  const days = goalDaysLeft(p);

  return (
    <>
      <View className="flex-row items-center justify-between gap-2">
        <Text className="font-ui text-text-3 flex-1" style={{ fontSize: rf(15) }}>Goal: {money(goal.targetCents)} by {shortMonthYear(goal.deadline)}</Text>
        <Text className="font-ui-semibold" style={{ fontSize: rf(15), color: colors.brand }} onPress={() => router.push("/goals")} accessibilityRole="link" accessibilityLabel="Change your goal" suppressHighlighting>Change</Text>
      </View>
      {say(p.status === "ended" ? "Your goal date has passed." : arrives ? `You’re heading for ${monthYear(arrives)}.` : p.pace == null ? "Your date is on its way." : p.pace > 0 ? "This goal is a long way off." : "You’re not getting closer yet.")}
      {move && p.pace != null && (
        <Note className="mt-2.5">
          <Strong tone={move.later ? "text-warning" : "text-positive"}>{move.span} {move.later ? "later" : "sooner"} than it looked a month ago.</Strong>{" "}
          {move.cause === "pace"
            ? `Your usual month is now ${money(p.pace)}, ${move.later ? "down" : "up"} from ${money(move.paceThen)}.`
            : move.added < 0
              ? `Your net worth fell ${money(-move.added)} in that time.`
              : `Your net worth grew ${money(move.added)} in that time, ${move.later ? "less" : "more"} than your usual ${money(move.paceThen)}.`}
        </Note>
      )}
      <Note className="mt-2.5">
        {p.status === "ended"
          ? `You were ${money(p.gap)} away. Pick a new date to keep going.`
          : p.pace == null
            ? "Tally needs about a month of history to work out when you’ll get there."
            : isNearDeadline(p)
              ? `${money(p.gap)} to go, with ${days} day${days === 1 ? "" : "s"} left.`
              : p.shortBy
                ? `${arrives ? `That’s ${timeliness(arrives, goal.deadline)}. ` : ""}Save ${money(p.shortBy)} more a month to get there on time.`
                : arrives
                  ? `That’s ${timeliness(arrives, goal.deadline)}. Keep going as you are.`
                  : null}
      </Note>
      {withPlan && (!arrives || withPlan < arrives) && (
        <Note className="mt-2.5">
          <Strong tone="text-positive">With the budgets you set for next month, it’s {monthYear(withPlan)}{planMove && `, ${planMove.span} sooner`}.</Strong> They free up {formatCents(planned)} a month.
        </Note>
      )}
      <PathChart path={path} />
      <View className="flex-row flex-wrap justify-between mt-4 mb-1.5" style={{ columnGap: 16, rowGap: 8 }}>
        {([["Today", p.current], ["Still to go", p.gap]] as const).map(([name, cents], i) => (
          <View key={name} className={i ? "items-end" : ""}>
            <Text className="font-ui text-text-3" style={{ fontSize: rf(14) }}>{name}</Text>
            <Text className="font-ui-semibold text-text" style={{ fontSize: rf(18), letterSpacing: tight(18), fontVariant: ["tabular-nums"] }}>{money(cents)}</Text>
          </View>
        ))}
      </View>
      {stop != null && reachStop && <Note>Next checkpoint: {money(stop)} in {shortMonthYear(reachStop)}</Note>}
    </>
  );
}

const needOf = (path: GoalPath) => (path.aim ? monthlyNeed(path.aim.p) : null);

function ThisMonth({ path }: { path: GoalPath }) {
  const money = usePrivateCents();
  const router = useRouter();
  const budgets = useBudgets(currentMonthParam());
  const safe = useSafeToSpend();
  const forecast = useForecast(30);
  // ?safe=1 from an alert email (via the web's /open and +native-intent) opens the breakdown.
  const params = useLocalSearchParams<{ safe?: string }>();
  const [open, setOpen] = useState(params.safe === "1");
  const now = path.months.at(-1);
  if (!now) return null;
  const { today } = path;
  const month = `${today.slice(0, 7)}-01`;
  const need = needOf(path);
  const summary = budgets.data ? monthSummary(budgets.data.budgets, { phase: "current", daysElapsed: Number(today.slice(8)), daysInMonth: Number(monthLastDay(month).slice(8)) }) : null;
  const allowance = spendAllowance(summary, safe.data ?? null, (c) => formatCents(c));
  const short = allowance?.state === "short";
  const cash = safe.data && safe.data.cash.length > 0 ? safe.data : null;
  const progress = now.saved + (now.other ?? 0);
  const soon = forecast.data?.events.slice(0, 5) ?? [];
  return (
    <Panel title="This month">
      <Lead>{money(progress, progress < 0)}</Lead>
      <Note>{need != null ? `closer to your goal, of the ${money(need)} you need each month` : "added to your net worth so far"}</Note>
      {need != null && need > 0 && <View className="my-3"><Meter parts={[now.saved, now.other ?? 0]} of={need} height={10} /></View>}
      <Note>
        {now.saved < 0 ? `You spent ${money(-now.saved)} more than came in.` : `You saved ${money(now.saved)}.`}
        {now.other != null && ` Markets and debt ${now.other < 0 ? "took" : "added"} ${money(Math.abs(now.other))}.`}
      </Note>
      {allowance && (
        <View className="mt-3">
          <Row
            onPress={() => (cash ? setOpen(true) : router.push("/(tabs)/budgets"))}
            name={short ? "Cash is short" : "You can spend"}
            note={allowance.reason}
            amount={formatCents(short ? allowance.shortBy : allowance.perDay)}
            unit={short ? "missing" : "a day"}
          />
        </View>
      )}
      {soon.length > 0 && (
        <>
          <Sub>Coming up</Sub>
          {soon.map((e) => <Line key={`${e.date}${e.sourceId}${e.label}`} lead={<EventMark kind={e.kind} />} gain={e.amount > 0} name={e.label} note={shortDay(e.date)} amount={e.amount > 0 ? money(e.amount, true) : formatCents(e.amount, { signed: true })} />)}
          <View className="mt-1"><More href="/forecast">Everything coming up</More></View>
        </>
      )}
      {cash && <SafeToSpendSheet s={open ? cash : null} onClose={() => setOpen(false)} forecastLink />}
    </Panel>
  );
}

function LastSix({ path }: { path: GoalPath }) {
  const money = usePrivateCents();
  const need = needOf(path);
  const full = path.months.slice(0, -1).filter((m) => m.other != null);
  const hits = need != null ? full.filter((m) => m.saved + m.other! >= need).length : null;
  const saved = path.months.slice(0, -1).filter((m) => m.saved !== 0);
  const a = saved[0];
  const b = saved.at(-1);
  return (
    <Panel title="Your last six months">
      {hits != null && full.length > 0 && <Lead>{hits} of {full.length} on target</Lead>}
      {a && b && a !== b && <Note>Your own saving went from {money(a.saved)} in {monthName(a.month)} to {money(b.saved)} in {monthName(b.month)}.</Note>}
      {path.months.some((m) => m.saved || m.other) ? <SixMonths months={path.months} need={need} /> : <Note className="mt-2">Each month shows up here, starting with your first full one.</Note>}
    </Panel>
  );
}

function SavePanel({ rows, month }: { rows: CategoryMonths[]; month: string }) {
  const ideas = savingIdeas(rows).slice(0, 4);
  const changes = rows.filter((c) => isPlannedCut(c) || isActiveCut(c));
  const next = shiftMonth(month, 1);
  return (
    <Panel title="Where you could save">
      {ideas.length > 0 ? (
        <>
          <Lead unit="a month">{formatCents(ideas.reduce((s, c) => s + c.room.room, 0))}</Lead>
          <Note className="mt-0.5 mb-2">if these went back to your lowest month</Note>
          {ideas.map((c, i) => (
            <Row
              key={c.id}
              first={i === 0}
              href={`/category/${c.id}`}
              lead={<CategoryMark id={c.id} name={c.name} />}
              name={c.name}
              note={`Usually ${formatCents(c.room.usual)}, ${formatCents(c.room.low)} in ${shortMonth(c.room.lowMonth)}`}
              extra={<Spark row={c} />}
              amount={formatCents(c.room.room)}
              unit="a month"
            />
          ))}
        </>
      ) : (
        <Note className="mt-2">{rows.some((c) => c.room) ? "Nothing stands out. Your spending is close to your own lowest months." : "After three full months of spending, Tally can compare each month with your own lowest."}</Note>
      )}
      {changes.length > 0 && (
        <>
          <Sub>Changes you’ve made</Sub>
          {changes.map((c, i) => {
            const left = c.budget != null ? c.budget - c.spent : 0;
            return isPlannedCut(c) ? (
              <Row key={c.id} first={i === 0} href={`/category/${c.id}`} lead={<CategoryMark id={c.id} name={c.name} />} name={c.name} note={`${formatCents(c.amounts.next!)} from ${shortDay(next)}`} amount="Planned" />
            ) : (
              <Row key={c.id} first={i === 0} href={`/category/${c.id}`} lead={<CategoryMark id={c.id} name={c.name} />} name={c.name} note={`${formatCents(c.spent)} spent of ${formatCents(c.budget!)}`} amount={`${formatCents(Math.abs(left))} ${left < 0 ? "over" : "left"}`} />
            );
          })}
        </>
      )}
    </Panel>
  );
}

function Spark({ row }: { row: CategoryMonths }) {
  const color = useCategoryColor()(row.id);
  const top = Math.max(...row.months.map((m) => m.spend), 1);
  return (
    <View className="flex-row items-end" style={{ width: 40, height: 28, gap: 2 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {row.months.map((m) => <View key={m.month} className="flex-1" style={{ height: `${Math.max(6, (m.spend / top) * 100)}%`, borderRadius: 1.5, backgroundColor: color }} />)}
    </View>
  );
}
