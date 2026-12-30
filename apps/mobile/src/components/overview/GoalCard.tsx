import { Pressable, Text, View } from "react-native";
import { useRouter, type Href } from "expo-router";
import { ChevronRight, Target } from "lucide-react-native";
import { isNearDeadline } from "@tally/core/goalMath";
import { Card, useStickerShadow } from "@/components/ui/Card";
import { PillButton } from "@/components/ui/PillButton";
import { GoalReached } from "@/components/overview/GoalReached";
import { GOAL_STATUS, daysLeftLabel, deadlineLabel, goalLine, usePrivateMoney } from "@/lib/goalCopy";
import type { GoalSummary } from "@/lib/queries/goals";
import { useThemeColors } from "@/theme/useThemeColors";
import { tight, useRF } from "@/theme/responsiveFont";

/**
 * The year-end goal on Overview (Tally Pop only; the caller checks). Taps
 * through to the Goals screen. Without a goal: one line, one action.
 */
/**
 * `showCurrent`: the Goals screen adds today's net worth to the sub line;
 * Overview leaves it out, since the net worth card above already shows it.
 * `linked={false}` on the Goals screen itself, where a tap pushed another
 * copy of the screen it's already on.
 */
export function GoalCard({ summary, showCurrent = false, linked = true }: { summary: GoalSummary | undefined; showCurrent?: boolean; linked?: boolean }) {
  const router = useRouter();
  const colors = useThemeColors();
  const rf = useRF();
  const money = usePrivateMoney();
  if (!summary) return null;
  if (!summary.goal || !summary.projection) {
    return (
      <Card className="p-5 gap-4">
        <View className="flex-row items-center gap-3.5">
          <View className="w-10 h-10 rounded-control bg-brand-subtle items-center justify-center">
            <Target size={20} color={colors.brand} strokeWidth={1.75} />
          </View>
          <View className="flex-1">
            <Text className="font-ui-semibold text-text" style={{ fontSize: rf(16) }}>Set a goal for the year</Text>
            <Text className="font-ui text-text-2" style={{ fontSize: rf(13) }}>Pick a net worth to reach. Tally checks your pace every month.</Text>
          </View>
        </View>
        {linked && <PillButton label="Set a goal" size="md" onPress={() => router.push("/goals" as Href)} />}
      </Card>
    );
  }
  const p = summary.projection;
  if (p.status === "reached") {
    return (
      <Card className="p-5">
        <GoalReached summary={summary} showNow={showCurrent} />
      </Card>
    );
  }
  const status = GOAL_STATUS[p.status];
  const tone = colors[status.tone]!;
  const toneBg = status.tone === "text-2" ? colors.sunken! : colors[`${status.tone}-subtle`]!;
  return (
    <Pressable onPress={() => router.push("/goals" as Href)} disabled={!linked} accessibilityRole={linked ? "button" : undefined} accessibilityLabel={`Year-end goal, ${status.label}. ${goalLine(summary, money)}`}>
      <Card className="p-5 gap-3">
        <Text className="font-ui-semibold text-text-2" style={{ fontSize: rf(14) }}>Year-end goal</Text>
        <Text className="font-display text-text" style={{ fontSize: rf(26), letterSpacing: tight(26), fontVariant: ["tabular-nums"] }}>
          {money(p.gap)}
        </Text>
        {/* Leads with what's left, not net worth again (Overview's card above has it). One size per line. */}
        <Text className="font-ui text-text-2" style={{ fontSize: rf(14), fontVariant: ["tabular-nums"] }}>
          {`${p.status === "ended" ? "short of" : "left to reach"} ${money(p.target)} by ${deadlineLabel(summary.goal.deadline)}`}
          {showCurrent ? ` · now ${money(p.current)}` : ""}
        </Text>
        <View className="h-2.5 rounded-full bg-sunken overflow-hidden">
          <View className="h-full rounded-full bg-brand" style={{ width: `${p.progress * 100}%` }} />
        </View>
        <View className="flex-row flex-wrap items-center gap-2">
          <View className="flex-row items-center gap-1.5 rounded-full px-2.5 py-1" style={{ backgroundColor: toneBg }}>
            <status.icon size={13} color={tone} strokeWidth={2} />
            <Text className="font-ui-semibold" style={{ fontSize: rf(13), color: tone }}>{status.label}</Text>
          </View>
          <Text className="font-ui text-text flex-shrink" style={{ fontSize: rf(14), fontVariant: ["tabular-nums"] }}>{goalLine(summary, money)}</Text>
        </View>
      </Card>
    </Pressable>
  );
}

/** Budgets' one line about the goal (Tally Pop, current month); taps through to Goals. */
export function GoalBudgetLine({ summary }: { summary: GoalSummary | undefined }) {
  const router = useRouter();
  const colors = useThemeColors();
  const rf = useRF();
  const money = usePrivateMoney();
  const edge = useStickerShadow();
  if (!summary?.goal || !summary.projection) return null;
  const p = summary.projection;
  const status = GOAL_STATUS[p.status];
  const tone = colors[status.tone]!;
  // The verdict, then the one number that matters next to a budget.
  const detail =
    p.status === "reached"
      ? p.current > p.target
        ? `${money(p.current - p.target)} past`
        : null
      : isNearDeadline(p)
        ? `${money(p.gap)} to go, ${daysLeftLabel(p)}`
        : p.status === "off_track"
      ? `spend ${money(Math.round(p.shortBy!))} less a month`
      : p.status === "on_track"
        ? `${money(p.gap)} to go`
        : null;
  return (
    <Pressable
      onPress={() => router.push("/goals" as Href)}
      className="flex-row items-center gap-3 mt-3 rounded-card bg-surface px-4 py-4 active:opacity-80"
      style={[{ minHeight: 56 }, edge]}
      accessibilityRole="link"
      accessibilityLabel={`Year-end goal, ${status.label}${detail ? `, ${detail}` : ""}`}
    >
      <status.icon size={18} color={tone} strokeWidth={2} />
      {/* Plain word wrap: fills the line, the words that don't fit go to the next. */}
      <Text className="font-ui text-text-2 flex-1" style={{ fontSize: rf(15), lineHeight: rf(20), fontVariant: ["tabular-nums"] }}>
        <Text className="font-ui-semibold text-text">Year-end goal</Text> · <Text className="font-ui-semibold" style={{ color: tone }}>{status.label}</Text>
        {detail ? ` · ${detail}` : ""}
      </Text>
      <ChevronRight size={16} color={colors["text-3"]} strokeWidth={1.75} />
    </Pressable>
  );
}
