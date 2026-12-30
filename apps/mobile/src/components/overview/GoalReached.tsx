import { Pressable, Text, View } from "react-native";
import { useRouter, type Href } from "expo-router";
import { leadsWithNextGoal, reachedMark } from "@tally/core/goalMath";
import { DrawnTally } from "@/components/overview/DrawnTally";
import { deadlineLabel, usePrivateMoney } from "@/lib/goalCopy";
import { useSkipReachedGoal, type GoalSummary } from "@/lib/queries/goals";
import { usePrivacy } from "@/lib/PrivacyContext";
import { todayISO } from "@/lib/today";
import { useThemeColors } from "@/theme/useThemeColors";
import { tight, useRF } from "@/theme/responsiveFont";

export interface ReachedTones {
  text: string;
  dim: string;
  bar: string;
  mark: string;
  accent: string;
  button: string;
  onButton: string;
  link: string;
}

/**
 * A reached year-end goal, on Overview and Goals (mobile's copy of web's
 * components/goals/GoalReached.tsx): what was passed, by how much and
 * when, how far net worth came, and what to do next. `tones` lets the goal
 * view's grape card use its own colours.
 */
export function GoalReached({ summary, tones, showNow = true }: { summary: GoalSummary; tones?: ReachedTones; showNow?: boolean }) {
  const router = useRouter();
  const colors = useThemeColors();
  const rf = useRF();
  const money = usePrivateMoney();
  const { hidden } = usePrivacy();
  const skip = useSkipReachedGoal();
  const goal = summary.goal!;
  const p = summary.projection!;
  const { next, nextYear } = summary;
  const today = todayISO();
  const c: ReachedTones = tones ?? {
    text: colors.text!,
    dim: colors["text-2"]!,
    bar: colors["brand-fill"]!,
    mark: colors.text!,
    accent: colors.brand!,
    button: colors["brand-fill"]!,
    onButton: colors["on-brand"]!,
    link: colors.brand!,
  };

  const mark = reachedMark(goal.startCents, p.target, p.current) * 100;
  const open = goal.deadline >= today;
  const past = p.current - p.target;
  const figure = hidden ? "Goal reached" : money(p.target);
  const line = hidden ? null : past > 0 ? `${money(past)} past your goal` : "Right on your goal";
  const reached = summary.reachedOn ? `Reached ${deadlineLabel(summary.reachedOn)}` : null;

  const setNext = nextYear != null && !next ? { href: "/goals?next=1", label: `Set your ${nextYear} goal` } : null;
  const raise = open ? { href: "/goals?edit=1", label: "Raise this year's target" } : null;
  // One at a time; Goals has both.
  const action = leadsWithNextGoal(goal.deadline, today) || !open ? (setNext ?? raise) : (raise ?? setNext);
  const small = { fontSize: rf(13), color: c.dim, fontVariant: ["tabular-nums" as const] };

  return (
    <View className="gap-4">
      <View className="flex-row items-center gap-3.5" accessible accessibilityLabel={[hidden ? figure : `You passed ${figure}`, line].filter(Boolean).join(". ")}>
        <DrawnTally seenKey={`${goal.id}.${p.target}`} color={c.text} accent={c.accent} />
        {/* The amount has a line to itself, so it never wraps on a narrow phone. */}
        <View className="flex-1">
          {!hidden && <Text className="font-ui-medium" style={{ fontSize: rf(14), lineHeight: rf(19), color: c.dim }}>You passed</Text>}
          <Text className="font-display" style={{ fontSize: rf(26), letterSpacing: tight(26), lineHeight: rf(33), color: c.text }} numberOfLines={1} adjustsFontSizeToFit>{figure}</Text>
          {line && <Text className="font-ui" style={{ fontSize: rf(14), lineHeight: rf(20), color: c.dim, fontVariant: ["tabular-nums"] }}>{line}</Text>}
        </View>
      </View>

      <View className="gap-2">
        <View style={{ height: 10, borderRadius: 5, backgroundColor: c.bar }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={{ position: "absolute", top: -4, bottom: -4, left: `${mark}%`, marginLeft: -1.5, width: 3, borderRadius: 2, backgroundColor: c.mark }} />
        </View>
        <View className="flex-row flex-wrap justify-between" style={{ columnGap: 12, rowGap: 2 }}>
          <Text className="font-ui" style={small}>{hidden ? `Since ${deadlineLabel(goal.startDate)}` : `Up ${money(p.current - goal.startCents)} since ${deadlineLabel(goal.startDate)}`}</Text>
          {reached && <Text className="font-ui" style={small}>{reached}</Text>}
          {showNow && !hidden && <Text className="font-ui" style={small}>Now {money(p.current)}</Text>}
        </View>
      </View>

      {next && (
        <Pressable onPress={() => router.push("/goals?next=1" as Href)} accessibilityRole="button" hitSlop={8} className="active:opacity-70">
          <Text className="font-ui" style={{ fontSize: rf(14), color: c.dim, fontVariant: ["tabular-nums"] }}>
            {next.deadline.slice(0, 4)} goal: <Text className="font-ui-semibold" style={{ color: c.text }}>{money(next.targetCents)}</Text>, from {deadlineLabel(next.startDate)}. <Text className="font-ui-semibold" style={{ color: c.link }}>Change</Text>
          </Text>
        </Pressable>
      )}

      {action && !summary.skipped && (
        <View className="flex-row flex-wrap items-center" style={{ gap: 4 }}>
          <Pressable
            onPress={() => router.push(action.href as Href)}
            accessibilityRole="button"
            className="rounded-full items-center justify-center px-4 active:opacity-80"
            style={{ minHeight: 44, flexGrow: 6, backgroundColor: c.button }}
          >
            <Text className="font-ui-semibold" style={{ fontSize: rf(15), color: c.onButton }}>{action.label}</Text>
          </Pressable>
          {open && (
            <Pressable onPress={() => skip.mutate()} accessibilityRole="button" className="rounded-full items-center justify-center px-4 active:opacity-70" style={{ minHeight: 44, flexGrow: 1 }}>
              <Text className="font-ui-semibold" style={{ fontSize: rf(15), color: c.dim }}>Not now</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}
