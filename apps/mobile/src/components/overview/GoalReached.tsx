import { Pressable, Text, View } from "react-native";
import { useRouter, type Href } from "expo-router";
import { daysToSpare, leadsWithNextGoal, reachedMark } from "@tally/core/goalMath";
import { DrawnTally } from "@/components/overview/DrawnTally";
import { deadlineLabel, usePrivateMoney } from "@/lib/goalCopy";
import type { GoalSummary } from "@/lib/queries/goals";
import { usePrivacy } from "@/lib/PrivacyContext";
import { todayISO } from "@/lib/today";
import { useThemeColors } from "@/theme/useThemeColors";
import { useRF } from "@/theme/responsiveFont";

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
 * components/goals/GoalReached.tsx): what was passed, by how much and how
 * early, how far net worth came, and what to do next. `tones` lets the goal
 * view's grape card use its own colours.
 */
export function GoalReached({ summary, tones, showNow = true }: { summary: GoalSummary; tones?: ReachedTones; showNow?: boolean }) {
  const router = useRouter();
  const colors = useThemeColors();
  const rf = useRF();
  const money = usePrivateMoney();
  const { hidden } = usePrivacy();
  const goal = summary.goal!;
  const p = summary.projection!;
  const { next, nextYear } = summary;
  const today = todayISO();
  const c: ReachedTones = tones ?? {
    text: colors.text!,
    dim: colors["text-2"]!,
    bar: colors.brand!,
    mark: colors.text!,
    accent: colors.brand!,
    button: colors.brand!,
    onButton: colors["on-brand"]!,
    link: colors.brand!,
  };

  const mark = reachedMark(goal.startCents, p.target, p.current) * 100;
  const open = goal.deadline >= today;
  const past = p.current - p.target;
  const title = hidden ? "You passed your goal" : `You passed ${money(p.target)}`;
  const spare = daysToSpare(summary.reachedOn, goal.deadline);
  const line = hidden ? (spare ? `${spare.replace(/^, w/, "W")}.` : null) : `${past > 0 ? `${money(past)} past your goal` : "Right on your goal"}${spare}.`;

  const setNext = nextYear != null && !next ? { href: "/goals?next=1", label: `Set your ${nextYear} goal` } : null;
  const raise = open ? { href: "/goals?edit=1", label: "Raise this year's target" } : null;
  const actions = (leadsWithNextGoal(goal.deadline, today) || !open ? [setNext, raise] : [raise, setNext]).filter((a) => a != null);
  const small = { fontSize: rf(13), color: c.dim, fontVariant: ["tabular-nums" as const] };

  return (
    <View className="gap-4">
      <View className="flex-row items-center gap-3.5" accessible accessibilityLabel={[title, line].filter(Boolean).join(". ")}>
        <DrawnTally seenKey={`${goal.id}.${p.target}`} color={c.text} accent={c.accent} />
        <View className="flex-1 gap-0.5">
          <Text className="font-display" style={{ fontSize: rf(24), lineHeight: rf(29), color: c.text }}>{title}</Text>
          {line && <Text className="font-ui" style={{ fontSize: rf(14), lineHeight: rf(20), color: c.dim, fontVariant: ["tabular-nums"] }}>{line}</Text>}
        </View>
      </View>

      <View className="gap-2">
        <View style={{ height: 10, borderRadius: 5, backgroundColor: c.bar }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={{ position: "absolute", top: -4, bottom: -4, left: `${mark}%`, marginLeft: -1.5, width: 3, borderRadius: 2, backgroundColor: c.mark }} />
        </View>
        <View className="flex-row flex-wrap justify-between" style={{ columnGap: 12, rowGap: 2 }}>
          <Text className="font-ui" style={small}>{hidden ? `Since ${deadlineLabel(goal.startDate)}` : `Up ${money(p.current - goal.startCents)} since ${deadlineLabel(goal.startDate)}`}</Text>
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

      {actions.length > 0 && (
        <View className="gap-1">
          {actions.map((a, i) => (
            <Pressable
              key={a.href}
              onPress={() => router.push(a.href as Href)}
              accessibilityRole="button"
              className="rounded-full items-center justify-center px-5 active:opacity-80"
              style={{ minHeight: 44, backgroundColor: i === 0 ? c.button : "transparent" }}
            >
              <Text className="font-ui-semibold" style={{ fontSize: rf(14.5), color: i === 0 ? c.onButton : c.link }}>{a.label}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}
