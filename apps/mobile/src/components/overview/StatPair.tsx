import { View, Text, Pressable, PixelRatio, useWindowDimensions } from "react-native";
import { useRouter, type Href } from "expo-router";
import { creditHealth } from "@tally/core/overviewView";
import { formatCents, formatPercent } from "@tally/core/money";
import { MoneyText } from "@/components/ui/MoneyText";
import { usePrivacy } from "@/lib/PrivacyContext";
import type { UtilizationResult } from "@/lib/queries/liabilities";
import { hairline } from "@/theme/colors";
import { useThemeColors } from "@/theme/useThemeColors";
import { useRF } from "@/theme/responsiveFont";
import { useStickerShadow } from "@/components/ui/Card";

/**
 * Investments and Credit used in one card, a hairline between the two. One
 * figure alone fills the card; none renders nothing. Stacks to a column on
 * narrow screens or large text. Each side opens its own screen. Credit shows
 * the balance and limit behind the percentage (hidden with the privacy toggle,
 * since a card balance is an account balance) and says when a card without a
 * reported limit is left out of the ratio.
 *
 * `inCard` renders it as the last section of another card (Overview's This
 * month): no card of its own, a hairline above like the Income / Saved row,
 * and no divider between the two -- the same grammar as the row above it.
 */
export function StatPair({ investmentsCents, credit, highCards = 0, inCard = false }: { investmentsCents: number | null; credit: UtilizationResult | null; highCards?: number; inCard?: boolean }) {
  const router = useRouter();
  const colors = useThemeColors();
  const rf = useRF();
  const { width } = useWindowDimensions();
  const { hidden } = usePrivacy();
  const sticker = useStickerShadow();
  const utilization = credit?.utilization ?? null;
  if (investmentsCents == null && utilization == null) return null;
  const stacked = width < 340 || PixelRatio.getFontScale() > 1.15;
  const both = investmentsCents != null && utilization != null;
  const health = utilization != null ? creditHealth(utilization) : null;
  const fill = health?.tone === "warning" ? colors.warning : colors["brand-fill"];
  const meter = utilization != null && (
    <View className="h-[5px] rounded-full bg-sunken overflow-hidden mt-0.5">
      <View style={{ width: `${Math.min(1, Math.max(0, utilization)) * 100}%`, height: "100%", backgroundColor: fill }} />
    </View>
  );
  const amounts = credit && !hidden ? `${formatCents(credit.totalBalance)} of ${formatCents(credit.totalLimit)} limit` : null;
  // A healthy total can hide one maxed card; say so. When the total is already High the note adds nothing.
  const highNote = health?.label === "Healthy" && highCards > 0 ? `${highCards} card${highCards === 1 ? " is" : "s are"} high` : null;
  const excluded = credit && credit.excludedCount > 0 ? `${credit.excludedCount} card${credit.excludedCount === 1 ? "" : "s"} without a limit not counted` : null;
  const divider = stacked ? { height: 1, marginHorizontal: 16 } : { width: 1, marginVertical: 16 };
  // Inside another card the sides take no padding of their own (the card has it) and sit in a row with a gap.
  const pad = inCard ? "" : "p-4";

  const body = (
    <>
      {investmentsCents != null && (
        <Pressable onPress={() => router.push("/investments")} className={`flex-1 ${pad} gap-1.5 active:opacity-80`} accessibilityRole="button" accessibilityLabel="Investments">
          <Text className="font-ui-medium text-text-2" style={{ fontSize: rf(12) }}>Investments</Text>
          <MoneyText cents={investmentsCents} className="font-ui-semibold text-text" style={{ fontSize: rf(18) }} numberOfLines={1} adjustsFontSizeToFit />
          <Text className="font-ui text-text-3" style={{ fontSize: rf(12) }}>Portfolio value</Text>
        </Pressable>
      )}
      {both && !inCard && <View style={[{ backgroundColor: hairline(colors) }, divider]} />}
      {utilization != null && health && (
        <Pressable
          onPress={() => router.push("/cards" as Href)}
          className={`flex-1 ${pad} active:opacity-80 ${both ? "gap-1.5" : "flex-row items-center justify-between gap-4"}`}
          accessibilityRole="button"
          accessibilityLabel={`Credit used ${formatPercent(utilization)}, ${health.label}${highNote ? `, ${highNote}` : ""}`}
        >
          {both ? (
            <>
              <Text className="font-ui-medium text-text-2" style={{ fontSize: rf(12) }}>Credit used</Text>
              <View className="flex-row items-baseline gap-1.5">
                <Text className="font-ui-semibold text-text" style={{ fontSize: rf(18) }}>{Math.round(utilization * 100)}%</Text>
                <Text className="font-ui-medium" style={{ fontSize: rf(12), color: health.tone === "warning" ? colors.warning : colors.positive }}>{health.label}</Text>
              </View>
              {meter}
              {amounts && <Text className="font-ui text-text-3" style={{ fontSize: rf(12) }}>{amounts}</Text>}
              {highNote && <Text className="font-ui-medium" style={{ fontSize: rf(12), color: colors.warning }}>{highNote}</Text>}
              {excluded && <Text className="font-ui text-text-3" style={{ fontSize: rf(12) }}>{excluded}</Text>}
            </>
          ) : (
            <>
              <View className="gap-1.5 flex-shrink">
                <Text className="font-ui-medium text-text-2" style={{ fontSize: rf(12) }}>Credit used</Text>
                {amounts && <Text className="font-ui text-text-3" style={{ fontSize: rf(12) }}>{amounts}</Text>}
                {highNote && <Text className="font-ui-medium" style={{ fontSize: rf(12), color: colors.warning }}>{highNote}</Text>}
                {excluded && <Text className="font-ui text-text-3" style={{ fontSize: rf(12) }}>{excluded}</Text>}
              </View>
              <View className="flex-1 max-w-[100px]">{meter}</View>
              <View className="items-end">
                <Text className="font-ui-semibold text-text" style={{ fontSize: rf(18) }}>{Math.round(utilization * 100)}%</Text>
                <Text className="font-ui-medium" style={{ fontSize: rf(12), color: health.tone === "warning" ? colors.warning : colors.positive }}>{health.label}</Text>
              </View>
            </>
          )}
        </Pressable>
      )}
    </>
  );

  if (inCard) {
    return (
      <View className={`mt-4 pt-4 ${stacked ? "gap-4" : "flex-row gap-3"}`} style={{ borderTopWidth: 1, borderTopColor: hairline(colors) }}>
        {body}
      </View>
    );
  }

  return (
    // Tally Pop: ink outline + the sticker shadow on an outer view (iOS drops the shadow of a clipping view).
    <View className="rounded-card" style={sticker}>
    <View className={`rounded-card bg-surface border-card border-ink overflow-hidden ${stacked ? "" : "flex-row"}`}>
      {body}
    </View>
    </View>
  );
}
