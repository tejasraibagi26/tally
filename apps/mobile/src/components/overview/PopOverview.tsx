import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "@/lib/useAppRouter";
import { ChevronRight } from "lucide-react-native";
import { formatCents } from "@tally/core/money";
import { monthLastDay } from "@tally/core/budgetMath";
import { finishedDays, isFirstDayOfMonth, onPaceLine } from "@tally/core/popView";
import { todayISO } from "@/lib/today";
import { TallyMarks } from "@/components/ui/TallyMarks";
import { useThemeColors } from "@/theme/useThemeColors";
import { useStickerShadow } from "@/components/ui/Card";
import { tight, useRF } from "@/theme/responsiveFont";

/*
 * Overview's Pop pieces (mobile's copy of web's
 * components/overview/PopOverview.tsx).
 */

/**
 * The net-worth hero. Pop Calm (mobile v2.18.0) unboxes it: the figure and
 * its chart sit straight on the canvas, as MOBILE_DESIGN.md first had it,
 * instead of on a solid grape card with a marigold shadow. NetWorthHero's
 * chart keeps its -20 margin, which now runs it to the screen's edges.
 */
export function HeroSurface({ children }: { children: ReactNode }) {
  return <View>{children}</View>;
}

/** On-pace days, on Budgets under what's left: finished days in a row under an even daily pace, as tally marks. Opens this month's transactions. */
export function OnPaceCard({ streak, dailyPace }: { streak: number; dailyPace: number }) {
  const colors = useThemeColors();
  const rf = useRF();
  const router = useRouter();
  const sticker = useStickerShadow();
  const ink = colors.text!;
  // The device's date: the user's own day. On the month's first day nothing
  // has finished yet, so the card says "New month" instead of a zero.
  const today = todayISO();
  const from = `${today.slice(0, 8)}01`;
  const fresh = isFirstDayOfMonth(today);
  const line = onPaceLine(streak, dailyPace, today, (c) => formatCents(c));
  return (
    <Pressable
      onPress={() => router.push({ pathname: "/(tabs)/transactions", params: { from, to: monthLastDay(from) } })}
      className="rounded-card bg-surface px-4 py-3 flex-row items-center gap-3 active:opacity-90"
      style={[{ minHeight: 56 }, sticker]}
      accessibilityRole="button"
      accessibilityLabel={fresh ? `On-pace days: new month. ${line}` : `On-pace days: ${streak}. ${line}`}
      accessibilityHint="Opens this month's transactions"
    >
      {fresh ? (
        <Text className="font-ui-semibold flex-1" style={{ color: ink, fontSize: rf(13) }}>
          <Text className="font-display" style={{ fontSize: rf(18) }}>New month</Text> · stay under {formatCents(dailyPace)} today
        </Text>
      ) : (
        <>
          {/* One group at most: the number beside it carries the count, and more
              groups squeeze the line onto two rows as the month goes on. */}
          {streak > 0 && <TallyMarks count={streak} max={5} height={24} color={ink} accent={colors.brand!} />}
          <Text className="font-display" style={{ color: ink, fontSize: rf(26), letterSpacing: tight(26), lineHeight: rf(32), fontVariant: ["tabular-nums"] }}>{streak}</Text>
          <Text className="font-ui-semibold flex-1" style={{ color: ink, fontSize: rf(13) }}>
            of {finishedDays(today)} {finishedDays(today) === 1 ? "day" : "days"} under your {formatCents(dailyPace)} pace
          </Text>
        </>
      )}
      <ChevronRight size={16} color={colors["text-3"]} strokeWidth={1.75} />
    </Pressable>
  );
}
