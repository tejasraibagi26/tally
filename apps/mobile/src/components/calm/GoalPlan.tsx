import { Alert, Pressable, Text, View } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { monthlyNeed } from "@tally/core/goalMath";
import { arrivalDate, dateMove } from "@tally/core/goalPath";
import { monthsSaved, paceBasis, stopsOnTheWay, waysToBeOnTime } from "@tally/core/homeView";
import { formatCents } from "@tally/core/money";
import { plannedSaving } from "@tally/core/spendingRoom";
import { Bleed } from "@/components/ui/Bleed";
import { PillButton } from "@/components/ui/PillButton";
import { Skeleton } from "@/components/ui/Skeleton";
import { usePrivacy } from "@/lib/PrivacyContext";
import { useGoalPath, useSpendingRoom, type PathMonth } from "@/lib/queries/calm";
import { useGoal, useSaveGoal } from "@/lib/queries/goals";
import { useRouter } from "@/lib/useAppRouter";
import { useThemeColors } from "@/theme/useThemeColors";
import { useRF } from "@/theme/responsiveFont";
import { GoalCard } from "./GoalCard";
import { Fact, GUTTER, LABEL_MAX, Meter, Note, Panel, Sub, monthDay, monthYear, shortMonth, shortMonthYear, usePrivateCents } from "./ui";

/**
 * What's behind the goal in the new look, web's GoalPlan: the card from
 * Home, each month against what it needs, ways to be on time, what was
 * saved, and the stops on the way. `onEdit` opens the amount, filled in when
 * it's given one; nothing changes until it's saved.
 */
export function GoalPlan({ onEdit, onEditNext }: { onEdit: (cents?: number) => void; onEditNext: (cents?: number) => void }) {
  const money = usePrivateCents();
  const router = useRouter();
  const path = useGoalPath().data;
  const summary = useGoal().data;
  const room = useSpendingRoom().data;
  const save = useSaveGoal();
  if (!path) return <Skeleton style={{ height: 430, borderRadius: 20 }} />;
  const { aim, move, months, today } = path;
  if (!aim) return null;

  const { goal, p, arrives } = aim;
  // Once this year's is done, the screen is about the next one.
  const edit = summary?.goal && goal.id !== summary.goal.id ? onEditNext : onEdit;
  const open = p.status !== "reached" && p.status !== "ended";
  const planned = plannedSaving(room ?? []);
  const withPlan = open && planned > 0 ? arrivalDate(today, p.current, goal.targetCents, (p.pace ?? 0) + planned) : null;
  const sooner = withPlan && arrives ? dateMove(arrives, withPlan) : null;
  const need = monthlyNeed(p);
  const top = Math.max(p.pace ?? 0, need ?? 0, 1) * 1.08;
  const rest = p.pace != null && p.saving != null ? p.pace - p.saving : null;
  const saved = monthsSaved(months);
  const stops = stopsOnTheWay(today, p);
  const ways = waysToBeOnTime(p, arrives, goal.deadline);

  function moveDate(date: string) {
    Alert.alert(`Move the date to ${monthDay(date)}, ${date.slice(0, 4)}?`, "Your amount stays the same. To pick a different date later, use Tally on the web.", [
      { text: "Cancel", style: "cancel" },
      { text: "Move the date", onPress: () => save.mutate({ targetCents: goal.targetCents, deadline: date }, { onError: () => Alert.alert("Couldn’t move the date", "Check your connection and try again.") }) },
    ]);
  }

  return (
    <>
      <View className="flex-row items-center justify-between gap-3" style={{ marginTop: -8 }}>
        <View className="flex-1"><Note className="">{`${money(goal.targetCents)} by ${shortMonthYear(goal.deadline)}`}</Note></View>
        <PillButton inline size="sm" variant="secondary" label="Change goal" onPress={() => edit()} />
      </View>
      <GoalCard path={path} summary={summary} title="Where you are">
        {open && move && <Fact label="Compared with a month ago">{`${move.span} ${move.later ? "later" : "sooner"}`}</Fact>}
        {withPlan && (!arrives || withPlan < arrives) && <Fact label="With next month’s budgets" tone="text-positive">{`${monthYear(withPlan)}${sooner ? `, ${sooner.span} sooner` : ""}`}</Fact>}
      </GoalCard>
      {open && (
        <>
          <Panel title="Each month">
            {p.pace == null ? (
              <Note className="mt-2">Tally needs about a month of history to work out what you add.</Note>
            ) : (
              <>
                <Note>{`Your average ${paceBasis(path.points, today)}.`}</Note>
                <View className="mt-3 gap-3.5">
                  <Compare label={p.pace < 0 ? "You lose" : "You add"} amount={money(Math.abs(p.pace))} value={p.pace} of={top} />
                  {need != null && <Compare label="You need" amount={money(need)} value={need} of={top} grey />}
                </View>
                {p.saving != null && rest != null && (
                  <>
                    <Sub>{p.pace < 0 ? "What that’s made of" : "What you add is made of"}</Sub>
                    <Fact first label={p.saving < 0 ? "Spent beyond what came in" : "Money you save"}>{money(p.saving, p.saving < 0)}</Fact>
                    <Fact label={rest < 0 ? "Investments falling or debt growing" : "Investments growing and debt paid down"}>{money(rest, rest < 0)}</Fact>
                  </>
                )}
              </>
            )}
          </Panel>
          <Panel title="To be on time">
            {ways ? (
              <>
                <Note className="mt-0.5 mb-1">Any one of these closes the gap.</Note>
                <Way first title={`Save ${money(ways.more)} ${ways.per}`} note="See where it could come from" onPress={() => router.push("/(tabs)?save=1")} />
                {/* Next year's goal always runs to Dec 31, so there's no date to move. */}
                {ways.date && edit === onEdit && <Way title={`Move the date to ${monthYear(ways.date)}`} note={ways.later!} onPress={save.isPending ? undefined : () => moveDate(ways.date!)} />}
                {ways.target != null && <Way title={`Lower the goal to ${money(ways.target)}`} note={`${money(ways.lessBy)} less`} onPress={() => edit(ways.target!)} />}
              </>
            ) : (
              <Note className="mt-2">{p.status === "on_track" ? "You’re on track. Keep going as you are." : "Ways to get there sooner show up once Tally knows your pace."}</Note>
            )}
          </Panel>
          <Panel title="What you saved">{saved.length > 0 ? <Saved months={saved} /> : <Note className="mt-2">Each full month shows up here.</Note>}</Panel>
          <Panel title="On the way">
            {stops.length > 0 ? (
              <View className="mt-1">{stops.map((s, i) => <Fact key={s.cents} first={i === 0} label={money(s.cents)}>{monthYear(s.date)}</Fact>)}</View>
            ) : (
              <Note className="mt-2">Dates show up here once today&apos;s pace leads to your goal.</Note>
            )}
          </Panel>
        </>
      )}
    </>
  );
}

function Compare({ label, amount, value, of, grey }: { label: string; amount: string; value: number; of: number; grey?: boolean }) {
  const colors = useThemeColors();
  const rf = useRF();
  return (
    <View className="gap-1.5" accessible accessibilityLabel={`${label} ${amount}`}>
      <View className="flex-row justify-between gap-3">
        <Text className="font-ui text-text" style={{ fontSize: rf(16) }}>{label}</Text>
        <Text className="font-ui-semibold text-text" style={{ fontSize: rf(16), fontVariant: ["tabular-nums"] }}>{amount}</Text>
      </View>
      <Meter parts={[value]} of={of} height={10} color={grey ? colors["text-3"] : undefined} />
    </View>
  );
}

function Way({ title, note, onPress, first }: { title: string; note: string; onPress?: () => void; first?: boolean }) {
  const colors = useThemeColors();
  const rf = useRF();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}. ${note}`} className="flex-row items-center gap-3 py-2.5 active:opacity-60" style={{ minHeight: 60, borderTopWidth: first ? 0 : 1, borderTopColor: colors.border }}>
      <View className="flex-1">
        <Text className="font-ui-medium text-text" style={{ fontSize: rf(16) }}>{title}</Text>
        <Text className="font-ui text-text-3" style={{ fontSize: rf(14) }}>{note}</Text>
      </View>
      <ChevronRight size={18} color={colors["text-3"]} strokeWidth={1.75} style={{ marginRight: -4 }} />
    </Pressable>
  );
}

const BARS = 130;

function Saved({ months }: { months: PathMonth[] }) {
  const colors = useThemeColors();
  const rf = useRF();
  const { hidden } = usePrivacy();
  const top = Math.max(...months.map((m) => Math.abs(m.saved)), 1);
  return (
    <Bleed inset={GUTTER}>
      <View className="flex-row items-end mt-4" style={{ gap: 6 }}>
        {months.map((m) => {
          const amount = hidden ? "••••" : formatCents(Math.round(m.saved / 100) * 100).replace(/\.00$/, "");
          return (
            <View key={m.month} className="flex-1 items-center gap-1.5" accessible accessibilityLabel={`${shortMonth(m.month)}, ${amount}`}>
              <Text maxFontSizeMultiplier={LABEL_MAX} numberOfLines={1} adjustsFontSizeToFit className="font-ui-semibold text-text" style={{ fontSize: rf(13), fontVariant: ["tabular-nums"] }}>{amount}</Text>
              <View style={{ alignSelf: "stretch", height: Math.max(2, (Math.abs(m.saved) / top) * BARS), borderTopLeftRadius: 6, borderTopRightRadius: 6, backgroundColor: m.saved < 0 ? colors.negative : colors["brand-fill"] }} />
              <Text maxFontSizeMultiplier={LABEL_MAX} className="font-ui text-text-3" style={{ fontSize: rf(13) }}>{shortMonth(m.month)}</Text>
            </View>
          );
        })}
      </View>
    </Bleed>
  );
}
