import { Pressable, Text, View } from "react-native";
import { useRouter, type Href } from "expo-router";
import { isNearDeadline } from "@tally/core/goalMath";
import { useStickerShadow } from "@/components/ui/Card";
import { GoalReached } from "@/components/overview/GoalReached";
import { GOAL_STATUS, daysLeftLabel, deadlineLabel, dippedLine, usePrivateMoney } from "@/lib/goalCopy";
import type { GoalSummary } from "@/lib/queries/goals";
import { usePrivacy } from "@/lib/PrivacyContext";
import { tight, useRF } from "@/theme/responsiveFont";

// Mirrors apps/web/components/goalview/GoalStand.tsx: net worth leads, with
// the goal that gives it a point. The bar runs from where the goal started
// to the target, filled to today, with a dot where the current pace lands
// you. A dot short of the right edge is the message.

/** The solid grape hero keeps its own colours in both schemes (DESIGN.md §1a). */
const HERO_BG = "#5B3BF5";
const ON_HERO = "#FFFFFF";
const ON_HERO_DIM = "#E6E0FF";
const MARIGOLD = "#FFC53D";

export function GoalStand({ netWorth, summary, deltaLine }: { netWorth: number; summary: GoalSummary | undefined; deltaLine?: string | null }) {
  const router = useRouter();
  const rf = useRF();
  const money = usePrivateMoney();
  const { hidden } = usePrivacy();
  const shadow = useStickerShadow();

  const p = summary?.projection;
  const goal = summary?.goal;
  const status = p ? GOAL_STATUS[p.status] : null;
  const Icon = status?.icon;
  const projectedPct =
    p?.projected != null && goal && goal.targetCents > goal.startCents
      ? Math.min(1, Math.max(0, (p.projected - goal.startCents) / (goal.targetCents - goal.startCents)))
      : null;

  const near = p != null && isNearDeadline(p);
  const reached = goal != null && p?.status === "reached";
  const dipped = summary && goal && p ? dippedLine(summary, money) : null;

  const top = (
    <>
      <Text className="font-ui-semibold" style={{ fontSize: rf(13), color: ON_HERO_DIM }}>
        Net worth
      </Text>
      <Text className="font-display" style={{ fontSize: rf(40), letterSpacing: tight(40), lineHeight: rf(44), color: ON_HERO }} numberOfLines={1} adjustsFontSizeToFit>
        {money(netWorth)}
      </Text>
      {deltaLine && !hidden && (
        <Text className="font-ui" style={{ fontSize: rf(13), color: ON_HERO_DIM, marginTop: 4 }}>
          {deltaLine}
        </Text>
      )}
    </>
  );
  const shell = [{ backgroundColor: HERO_BG }, shadow];
  const rule = { marginTop: 18, paddingTop: 16, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.22)" };

  // Reached and no-goal hold their own buttons, so neither is one big link.
  if (reached) {
    return (
      <View className="rounded-card p-5" style={shell}>
        {top}
        <View style={rule}>
          <GoalReached
            summary={summary!}
            showNow={false}
            tones={{ text: ON_HERO, dim: ON_HERO_DIM, bar: MARIGOLD, mark: ON_HERO, accent: MARIGOLD, button: ON_HERO, onButton: HERO_BG, link: ON_HERO }}
          />
        </View>
      </View>
    );
  }
  if (!goal || !p) {
    return (
      <View className="rounded-card p-5" style={shell}>
        {top}
        {/* Only once the server has said there's no goal; while it loads the card just shows net worth. */}
        {summary && (
          <View style={rule} className="gap-3.5">
            <Text className="font-ui" style={{ fontSize: rf(14), lineHeight: rf(20), color: ON_HERO_DIM }}>
              Pick a net worth to reach and Tally tells you whether you&apos;re on pace for it.
            </Text>
            <Pressable
              onPress={() => router.push("/goals" as Href)}
              accessibilityRole="button"
              className="rounded-full items-center justify-center active:opacity-80"
              style={{ minHeight: 46, backgroundColor: ON_HERO }}
            >
              <Text className="font-ui-semibold" style={{ fontSize: rf(15), color: HERO_BG }}>Set a goal</Text>
            </Pressable>
          </View>
        )}
      </View>
    );
  }

  return (
    <Pressable onPress={() => router.push("/goals" as Href)} accessibilityRole="button" accessibilityHint="Opens Goals" className="active:opacity-90">
      <View className="rounded-card p-5" style={shell}>
        {top}
        <View style={{ marginTop: 18 }}>
          <View style={{ height: 10, borderRadius: 5, backgroundColor: "rgba(255,255,255,0.22)" }}>
            <View style={{ height: 10, borderRadius: 5, backgroundColor: MARIGOLD, width: `${p.progress * 100}%` }} />
            {projectedPct != null && (
              <View style={{ position: "absolute", top: -2, left: `${projectedPct * 100}%`, marginLeft: -7, width: 14, height: 14, borderRadius: 7, backgroundColor: ON_HERO }} />
            )}
          </View>
          <View className="flex-row justify-between" style={{ marginTop: 8 }}>
            <Text className="font-ui" style={{ fontSize: rf(12), color: ON_HERO_DIM }}>
              Started {money(goal.startCents)}
            </Text>
            <Text className="font-ui-semibold" style={{ fontSize: rf(12), color: ON_HERO }}>
              Target {money(goal.targetCents)}
            </Text>
          </View>
        </View>

        <View style={rule}>
          <View
            className="flex-row items-center"
            style={{ alignSelf: "flex-start", gap: 5, backgroundColor: ON_HERO, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 }}
          >
            {Icon && <Icon size={12} color={HERO_BG} strokeWidth={2} />}
            <Text className="font-ui-semibold" style={{ fontSize: rf(12), color: HERO_BG }}>
              {status?.label}
            </Text>
          </View>
          <Text className="font-display" style={{ fontSize: rf(22), lineHeight: rf(29), color: ON_HERO, marginTop: 8 }}>
            {p.status === "ended"
              ? `${money(p.gap)} short`
              : near
                ? `${money(p.gap)} to go, ${daysLeftLabel(p)}`
                : p.status === "off_track" && p.shortBy != null
                  ? `${money(Math.round(p.shortBy))} a month short`
                  : p.neededPerMonth != null
                    ? `${money(Math.round(p.neededPerMonth))} a month from here`
                    : "Needs a month of history"}
          </Text>
          {dipped ? (
            <Text className="font-ui" style={{ fontSize: rf(13), color: ON_HERO_DIM, marginTop: 4 }}>{dipped}</Text>
          ) : p.projected != null ? (
            <Text className="font-ui" style={{ fontSize: rf(13), color: ON_HERO_DIM, marginTop: 4 }}>
              At the last three months{"'"} pace you land on {money(Math.round(p.projected))} by {deadlineLabel(goal.deadline)}.
            </Text>
          ) : null}
          {p.status === "ended" && summary?.nextYear != null && !summary.next && (
            <Pressable onPress={() => router.push("/goals?next=1" as Href)} accessibilityRole="button" className="rounded-full items-center justify-center active:opacity-80" style={{ minHeight: 46, marginTop: 14, backgroundColor: ON_HERO }}>
              <Text className="font-ui-semibold" style={{ fontSize: rf(15), color: HERO_BG }}>Set your {summary.nextYear} goal</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Pressable>
  );
}
