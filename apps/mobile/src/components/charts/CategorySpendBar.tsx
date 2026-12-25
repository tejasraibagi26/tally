import { Pressable, View, Text } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { useThemeColors } from "@/theme/useThemeColors";
import { useColorScheme } from "nativewind";
import { MoneyText } from "@/components/ui/MoneyText";
import { formatCents } from "@tally/core/money";
import { chartSeries } from "@/theme/colors";
import { useRF } from "@/theme/responsiveFont";
import { Bleed } from "@/components/ui/Bleed";
import type { BreakdownRow } from "@/lib/queries/spendBreakdown";

// One stacked bar over a labelled legend. Each category wears its own colour
// (row.colorSlot), the one it has on Budgets and in the lists; two that share
// a parent can share a slot, so the legend and the gaps tell them apart.
export function CategorySpendBar({ rows, limit = 6, onPressRow }: { rows: BreakdownRow[]; limit?: number; onPressRow?: (row: BreakdownRow) => void }) {
  const rf = useRF();
  const colors = useThemeColors();
  const { colorScheme } = useColorScheme();
  const series = colorScheme === "dark" ? chartSeries.dark : chartSeries.light;
  const top = rows.slice(0, limit);
  const colorOf = (row: BreakdownRow) => series[(((row.colorSlot || 1) - 1) % series.length + series.length) % series.length]!;

  if (top.length === 0) {
    return (
      <Text className="font-ui text-text-2 text-center py-8" style={{ fontSize: rf(14.5) }}>
        No spend in this period yet.
      </Text>
    );
  }

  return (
    <View className="gap-4 py-1">
      {/* Edge to edge of its card (Overview's p-5), square ends. */}
      <Bleed>
        <View className="flex-row h-3.5 gap-0.5 overflow-hidden">
          {top.map((row) => (
            // Shares of what's left after the gaps: percentage widths summed to 100% plus the gaps, and the overflow clipped the last segment.
            <View key={row.key} style={{ flexGrow: row.total, flexBasis: 0, backgroundColor: colorOf(row) }} />
          ))}
        </View>
      </Bleed>
      <View>
        {top.map((row) => (
          <Pressable
            key={row.key}
            disabled={!onPressRow}
            onPress={() => onPressRow?.(row)}
            accessibilityRole={onPressRow ? "button" : undefined}
            accessibilityLabel={`${row.label}, ${formatCents(row.total)}`}
            className="flex-row items-center gap-2 active:opacity-70"
            style={{ minHeight: onPressRow ? 44 : 30 }}
          >
            <View style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: colorOf(row) }} />
            <Text className="flex-1 font-ui text-text" style={{ fontSize: rf(14) }} numberOfLines={1}>
              {row.label}
            </Text>
            <MoneyText cents={row.total} mask={false} className="font-ui-medium text-text-2" style={{ fontSize: rf(14) }} />
            {onPressRow && <ChevronRight size={14} color={colors["text-3"]} strokeWidth={2.2} />}
          </Pressable>
        ))}
      </View>
    </View>
  );
}
