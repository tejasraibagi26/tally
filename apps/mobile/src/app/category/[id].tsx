import { useState } from "react";
import { Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatCents } from "@tally/core/money";
import { monthLastDay, shiftMonth } from "@tally/core/budgetMath";
import { arrivalDate, dateMove, timeliness } from "@tally/core/goalPath";
import { plannedSaving, type CategoryMonths } from "@tally/core/spendingRoom";
import { GUTTER, Headline, LABEL_MAX, Lead, Meter, More, Note, Panel, Strong, monthName, monthYear, shortMonth } from "@/components/calm/ui";
import { CategoryMark, useCategoryColor } from "@/components/calm/tone";
import { AppSlider } from "@/components/ui/AppSlider";
import { NotLoaded } from "@/components/ui/NotLoaded";
import { PillButton } from "@/components/ui/PillButton";
import { TitledScroll } from "@/components/ui/LargeTitle";
import { useScreenContentTop } from "@/components/ui/ScreenHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { Toast } from "@/components/ui/Toast";
import { useGoalPath, usePlanBudget, useSpendingRoom, useUndoPlan } from "@/lib/queries/calm";
import { withAlpha } from "@/theme/colors";
import { useThemeColors } from "@/theme/useThemeColors";
import { useRF } from "@/theme/responsiveFont";

const STEP = 500;
const BARS = 130;

interface GoalPace {
  today: string;
  current: number;
  target: number;
  deadline: string;
  /** Includes the other categories' planned cuts. */
  pace: number;
}

type ToastState = { message: string; tone: "positive" | "negative"; undo?: () => void } | null;

/** One category in the new look: this month, what if it were less, and its last six months. */
export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const top = useScreenContentTop();
  const room = useSpendingRoom();
  const path = useGoalPath();
  // The slider needs the page to hold still while it's dragged.
  const [sliding, setSliding] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  const row = room.data?.find((r) => r.id === id);
  const aim = path.data?.aim;
  const goal: GoalPace | null =
    row && path.data && aim && aim.p.pace != null && aim.p.status !== "reached" && aim.p.status !== "ended"
      ? { today: path.data.today, current: aim.p.current, target: aim.goal.targetCents, deadline: aim.goal.deadline, pace: aim.p.pace + plannedSaving(room.data!, row.id) }
      : null;

  return (
    <View className="flex-1 bg-canvas" style={{ paddingTop: top }}>
      <TitledScroll title={row?.name ?? "Category"} scrollEnabled={!sliding} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: GUTTER, paddingBottom: insets.bottom + 28, gap: 16 }}>
        {row ? (
          <>
            <ThisMonth row={row} />
            {/* Rent or a power bill isn't spending less by choice. */}
            {!row.fixed && <Panel title="What if you spent less?">
              {row.room ? (
                <SpendLess key={`${row.id}:${row.amounts.next}`} row={row} usual={row.room.usual} low={row.room.low} goal={goal} onSlidingChange={setSliding} onToast={setToast} />
              ) : (
                <Note className="mt-2">Tally needs three full months of spending here to know your usual month.</Note>
              )}
            </Panel>}
            <ByMonth row={row} />
          </>
        ) : room.isPending ? (
          <Skeleton style={{ height: 320, borderRadius: 20 }} />
        ) : room.isError ? (
          <NotLoaded onRetry={room.refetch} />
        ) : (
          <Note>This category has no spending or budget in the last six months.</Note>
        )}
      </TitledScroll>
      <Toast message={toast?.message ?? null} tone={toast?.tone} onHidden={() => setToast(null)} action={toast?.undo ? { label: "Undo", onPress: toast.undo } : undefined} bottom={insets.bottom + 16} />
    </View>
  );
}

function ThisMonth({ row }: { row: CategoryMonths }) {
  const colors = useThemeColors();
  const color = useCategoryColor()(row.id);
  const month = row.months.at(-1)!.month;
  return (
    <View>
      <View className="flex-row items-center gap-3">
        <CategoryMark id={row.id} name={row.name} size={48} />
        <View className="flex-1"><Headline label={`Spent in ${monthName(month)}`}>{formatCents(row.spent)}</Headline></View>
      </View>
      {row.budget != null && (
        <View className="mt-3 mb-1 gap-2">
          <Meter parts={[row.spent]} of={row.budget} color={row.spent > row.budget ? colors.negative : color} />
          <Note>{formatCents(Math.abs(row.budget - row.spent))} {row.spent > row.budget ? "over" : "left of"} {formatCents(row.budget)}</Note>
        </View>
      )}
      {row.room && <Note className="mt-1">Your usual month is {formatCents(row.room.usual)}. Your lowest was {formatCents(row.room.low)}, in {monthName(row.room.lowMonth)}.</Note>}
    </View>
  );
}

/** Try an amount, see the goal date move, then make it next month's budget. */
function SpendLess({ row, usual, low, goal, onSlidingChange, onToast }: { row: CategoryMonths; usual: number; low: number; goal: GoalPace | null; onSlidingChange: (on: boolean) => void; onToast: (t: ToastState) => void }) {
  const rf = useRF();
  const planned = row.amounts.next;
  const start = Math.round((planned ?? low) / STEP) * STEP;
  const [value, setValue] = useState(start);
  const plan = usePlanBudget();
  const undo = useUndoPlan();
  const nextMonth = monthName(shiftMonth(row.months.at(-1)!.month, 1));
  const max = Math.max(STEP, Math.ceil((Math.max(usual, start) * 1.2) / STEP) * STEP);
  const freed = usual - value;
  const arrives = goal && arrivalDate(goal.today, goal.current, goal.target, goal.pace + freed);
  const usually = goal && arrivalDate(goal.today, goal.current, goal.target, goal.pace);
  const move = usually && arrives ? dateMove(usually, arrives) : null;
  const failed = () => onToast({ message: "That didn't save. Try again.", tone: "negative" });

  // mutateAsync: saving remounts this (its key is the saved amount), which drops mutate's own callbacks.
  async function save() {
    try {
      const done = await plan.mutateAsync({ categoryId: row.id, amount: value });
      onToast({
        message: `${row.name} is ${formatCents(value)} from ${nextMonth}`,
        tone: "positive",
        undo: () => void undo.mutateAsync({ categoryId: row.id, previous: done.previous, seeded: done.seeded }).catch(failed),
      });
    } catch {
      failed();
    }
  }

  return (
    <>
      <Lead unit="a month">{formatCents(value)}</Lead>
      <View className="my-2">
        <AppSlider value={value} onValueChange={setValue} min={0} max={max} step={STEP} onSlidingChange={onSlidingChange} accessibilityLabel={`${row.name} each month`} valueText={formatCents(value)} />
      </View>
      <View style={{ minHeight: rf(21) * 3 }} accessibilityLiveRegion="polite">
        <Note>
          {Math.abs(freed) < STEP / 2 ? (
            "That’s your usual month, so nothing changes."
          ) : (
            <>
              {freed > 0 ? `That frees up ${formatCents(freed)} a month.` : `That’s ${formatCents(-freed)} more than usual.`}{" "}
              {goal && (arrives ? <>You’d reach your goal in <Strong>{monthYear(arrives)}</Strong>, {move ? `${move.span} ${move.later ? "later" : "sooner"}` : timeliness(arrives, goal.deadline)}.</> : "Your goal stays out of reach at that pace.")}
            </>
          )}
        </Note>
      </View>
      <View className="mt-3">
        <PillButton label={value === planned ? `This is your ${nextMonth} budget` : `Make this my ${nextMonth} budget`} onPress={save} loading={plan.isPending} disabled={value === planned} />
      </View>
    </>
  );
}

function ByMonth({ row }: { row: CategoryMonths }) {
  const color = useCategoryColor()(row.id);
  const rf = useRF();
  const month = row.months.at(-1)!.month;
  const top = Math.max(...row.months.map((m) => m.spend), 1);
  return (
    <Panel title="Month by month">
      <View className="flex-row items-end mt-5 mb-3">
        {row.months.map((m) => (
          <View key={m.month} className="flex-1 items-center" accessible accessibilityLabel={`${monthName(m.month)}, ${formatCents(m.spend)}`}>
            <Text maxFontSizeMultiplier={LABEL_MAX} className="font-ui text-text-3" numberOfLines={1} style={{ fontSize: rf(13), fontVariant: ["tabular-nums"] }}>{`$${Math.round(m.spend / 100).toLocaleString("en-US")}`}</Text>
            <View className="my-1.5" style={{ width: "72%", height: Math.max(2, (m.spend / top) * BARS), borderRadius: 5, backgroundColor: m.month === row.room?.lowMonth ? color : withAlpha(color, 0.35) }} />
            <Text maxFontSizeMultiplier={LABEL_MAX} className="font-ui text-text-3" style={{ fontSize: rf(13) }}>{shortMonth(m.month)}</Text>
          </View>
        ))}
      </View>
      {row.room && <Note className="mb-1">{monthName(row.room.lowMonth)} was your lowest full month.</Note>}
      <More href={`/transactions?category=${row.id}&from=${month}&to=${monthLastDay(month)}`}>See transactions</More>
      <More href="/budgets">{`Edit ${monthName(month)}’s budget`}</More>
    </Panel>
  );
}
