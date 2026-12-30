import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { Href } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react-native";
import { formatCents } from "@tally/core/money";
import { monthLastDay } from "@tally/core/budgetMath";
import type { CategoryMonths } from "@tally/core/spendingRoom";
import { AddTransactionSheet } from "@/components/AddTransactionSheet";
import { MoneyInOut } from "@/components/calm/MonthBars";
import { CalmPage, Headline, Line, Meter, More, Note, Notice, Panel, Row, monthDay, monthName, shortDay } from "@/components/calm/ui";
import { CategoryMark, EventMark, Mark, useCategoryColor } from "@/components/calm/tone";
import { CategoryAvatar } from "@/components/transactions/CategoryAvatar";
import { NativeIconButton } from "@/components/ui/NativeIconButton";
import { NotLoaded } from "@/components/ui/NotLoaded";
import { Skeleton } from "@/components/ui/Skeleton";
import { useSpendingRoom } from "@/lib/queries/calm";
import { useCashFlowTrend } from "@/lib/queries/cashflow";
import { useForecast } from "@/lib/queries/forecast";
import { useTransactions } from "@/lib/queries/transactions";
import { todayISO } from "@/lib/today";
import { useRouter } from "@/lib/useAppRouter";
import { useThemeColors } from "@/theme/useThemeColors";
import { tight, useRF } from "@/theme/responsiveFont";

const SHOWN = 6;
const SOURCES = ["spending-room", "cashflow", "forecast", "transactions"];

/** The new look's Spending tab, web's /spending: this month's total, each category, and the ways into the rest. */
export default function SpendingScreen() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const colors = useThemeColors();
  const rf = useRF();
  const room = useSpendingRoom();
  const cash = useCashFlowTrend(6);
  const forecast = useForecast(30);
  const recent = useTransactions();
  const [refreshing, setRefreshing] = useState(false);
  const [all, setAll] = useState(false);
  const [adding, setAdding] = useState(false);

  const today = todayISO();
  const month = `${today.slice(0, 7)}-01`;
  const rows = room.data ?? [];
  const budgeted = rows.filter((r) => r.budget != null);
  const left = budgeted.reduce((s, r) => s + r.budget! - r.spent, 0);
  const total = budgeted.reduce((s, r) => s + r.budget!, 0);
  const days = Number(monthLastDay(month).slice(8)) - Number(today.slice(8)) + 1;
  const used = rows.filter((r) => r.spent > 0 || r.budget != null);
  const bills = forecast.data?.events.filter((e) => e.amount < 0).slice(0, 5) ?? [];
  const page = recent.data?.pages[0];
  const toReview = page?.summary?.unreviewed ?? 0;

  async function refresh() {
    setRefreshing(true);
    await Promise.all(SOURCES.map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
    setRefreshing(false);
  }

  return (
    <>
      <CalmPage title="Spending" refreshing={refreshing} onRefresh={refresh} actions={<NativeIconButton icon={Plus} label="Add transaction" onPress={() => setAdding(true)} />}>
        {toReview > 0 && <Notice href="/transactions/review" action="Review" lead={<Mark icon="list-checks" hue="orange" />}>{`${toReview} new transaction${toReview === 1 ? "" : "s"} to check`}</Notice>}
        {room.data && cash.data ? (
          <>
            <View>
              <Headline label={`Spent in ${monthName(month)}`}>{formatCents(cash.data.months.at(-1)?.spend ?? 0)}</Headline>
              <Note>
                {total > 0
                  ? `${left >= 0 ? `${formatCents(left)} left of ${formatCents(total)}` : `${formatCents(-left)} over your ${formatCents(total)}`} in budgets, with ${days} day${days === 1 ? "" : "s"} to go.`
                  : "Set budgets to see what’s left as the month goes."}
              </Note>
            </View>
            <Panel title="Where it’s going" action={<More href="/budgets">{total > 0 ? "Budgets" : "Set budgets"}</More>}>
              {used.length === 0 && <Note className="mt-2">Nothing spent yet this month.</Note>}
              {(all ? used : used.slice(0, SHOWN)).map((r, i) => <CategoryRow key={r.id} row={r} first={i === 0} />)}
              {!all && used.length > SHOWN && (
                <Pressable onPress={() => setAll(true)} accessibilityRole="button" className="active:opacity-60" style={{ minHeight: 44, borderTopWidth: 1, borderTopColor: colors.border, justifyContent: "center" }}>
                  <Text className="font-ui-semibold text-brand" style={{ fontSize: rf(15) }}>Show {used.length - SHOWN} more</Text>
                </Pressable>
              )}
            </Panel>
          </>
        ) : room.isError || cash.isError ? (
          <NotLoaded onRetry={refresh} />
        ) : (
          <>
            <Skeleton style={{ height: 90, borderRadius: 20 }} />
            <Skeleton style={{ height: 420, borderRadius: 20 }} />
          </>
        )}
        {page && (
          <Panel title="Latest" action={<More href="/transactions">All transactions</More>}>
            {page.items.length === 0 && <Note className="mt-2">Nothing yet this month.</Note>}
            {page.items.slice(0, 6).map((t) => (
              <Line
                key={t.id}
                lead={<CategoryAvatar categoryName={t.categoryName} pfcDetailed={t.pfcDetailed} colorSlot={t.categoryColorSlot} isTransfer={t.isTransfer ?? false} uncategorized={!t.categoryName} size={36} />}
                gain={t.amount > 0}
                onPress={() => router.push(`/(tabs)/transactions/${t.id}`)}
                name={t.merchantName ?? t.name}
                note={`${t.isTransfer ? "Transfer" : (t.categoryName ?? "Needs a category")}, ${monthDay(t.postedDate)}`}
                amount={formatCents(t.amount, { signed: true })}
              />
            ))}
          </Panel>
        )}
        {bills.length > 0 && (
          <Panel title="Going out soon" action={<More href="/subscriptions">All bills</More>}>
            {bills.map((e) => <Line key={`${e.date}${e.sourceId}${e.label}`} lead={<EventMark kind={e.kind} />} name={e.label} note={shortDay(e.date)} amount={formatCents(e.amount, { signed: true })} />)}
          </Panel>
        )}
        {cash.data?.months.some((m) => m.income || m.spend) && (
          <Panel title="Money in and out"><MoneyInOut months={cash.data.months} /></Panel>
        )}
        <Panel title="Keep it tidy">
          <Row first lead={<Mark icon="tag" hue="pink" />} href="/tags" name="Tags" note="Group spending your own way, like a trip" />
          <Row lead={<Mark icon="magic-wand" hue="violet" />} href="/rules" name="Rules" note="Sort transactions automatically" />
        </Panel>
      </CalmPage>
      <AddTransactionSheet visible={adding} onClose={() => setAdding(false)} />
    </>
  );
}

function CategoryRow({ row: r, first }: { row: CategoryMonths; first: boolean }) {
  const router = useRouter();
  const colors = useThemeColors();
  const rf = useRF();
  const color = useCategoryColor()(r.id);
  const over = r.budget != null && r.spent > r.budget;
  const state = r.budget == null ? "No budget" : `${formatCents(Math.abs(r.budget - r.spent))} ${over ? "over" : "left of"} ${formatCents(r.budget)}`;
  const more = r.room != null && r.spent > r.room.usual * 1.05;
  return (
    <Pressable
      onPress={() => router.push(`/category/${r.id}` as Href)}
      accessibilityRole="button"
      accessibilityLabel={`${r.name}, ${formatCents(r.spent)} spent, ${state}${more ? ", more than usual" : ""}`}
      className="flex-row items-center gap-3 py-3.5 active:opacity-60"
      style={{ borderTopWidth: first ? 0 : 1, borderTopColor: colors.border }}
    >
      <CategoryMark id={r.id} name={r.name} />
      <View className="flex-1 gap-2">
        <View className="flex-row justify-between gap-3">
          <Text className="font-ui-semibold text-text flex-1" style={{ fontSize: rf(16) }}>{r.name}</Text>
          <Text className="font-ui-semibold text-text" style={{ fontSize: rf(16), letterSpacing: tight(16), fontVariant: ["tabular-nums"] }}>{formatCents(r.spent)}</Text>
        </View>
        {r.budget != null && <Meter parts={[r.spent]} of={r.budget} color={over ? colors.negative : color} />}
        <View className="flex-row flex-wrap justify-between" style={{ columnGap: 12 }}>
          <Text className={`font-ui ${over ? "text-negative" : "text-text-3"}`} style={{ fontSize: rf(14), fontVariant: ["tabular-nums"] }}>{state}</Text>
          {more && <Text className="font-ui text-warning" style={{ fontSize: rf(14) }}>More than usual</Text>}
        </View>
      </View>
    </Pressable>
  );
}
