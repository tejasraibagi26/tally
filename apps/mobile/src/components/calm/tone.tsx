import { View } from "react-native";
import { useColorScheme } from "nativewind";
import type { ForecastEvent } from "@tally/core/forecast";
import type { SolidIconKey } from "@tally/core/solidIcons";
import { SolidIcon } from "@/components/ui/SolidIcon";
import { CategoryAvatar } from "@/components/transactions/CategoryAvatar";
import { currentMonthParam, useBudgets } from "@/lib/queries/budgets";
import { useCategories } from "@/lib/queries/categories";
import { chartSeries, iconCircle } from "@/theme/colors";
import { useThemeColors } from "@/theme/useThemeColors";

/*
 * Colour in the new look says what something is: a category keeps the colour
 * and icon it has in Transactions and Budgets, on every screen.
 */

export type Hue = "green" | "orange" | "blue" | "amber" | "pink" | "violet";
/** Not a kind of money: settings, and leaving. */
type Plain = "grey" | "red";
const SLOT: Record<Hue, number> = { green: 0, orange: 1, blue: 2, amber: 3, pink: 4, violet: 6 };

function useSeries() {
  const { colorScheme } = useColorScheme();
  return colorScheme === "dark" ? chartSeries.dark : chartSeries.light;
}

/** A category's colour slot, the one picked on Budgets first. */
function useSlotOf() {
  const { data: categories } = useCategories();
  const { data: budgets } = useBudgets(currentMonthParam());
  return (id: string) => budgets?.budgets.find((b) => b.categoryId === id)?.colorSlot ?? categories?.categories.find((c) => c.id === id)?.colorSlot ?? null;
}

export function useCategoryColor() {
  const series = useSeries();
  const colors = useThemeColors();
  const slotOf = useSlotOf();
  return (id: string) => {
    const slot = slotOf(id);
    return slot ? series[(slot - 1) % series.length]! : colors.brand!;
  };
}

export function CategoryMark({ id, name, size = 36 }: { id: string; name: string; size?: number }) {
  const slotOf = useSlotOf();
  return <CategoryAvatar categoryName={name} colorSlot={slotOf(id)} size={size} />;
}

/** An icon on a soft circle of its colour, like a category's. */
export function Mark({ icon, hue, size = 36 }: { icon: SolidIconKey; hue: Hue | Plain; size?: number }) {
  const { colorScheme } = useColorScheme();
  const series = useSeries();
  const colors = useThemeColors();
  const color = hue === "grey" ? colors["text-2"]! : hue === "red" ? colors.negative! : series[SLOT[hue]]!;
  const look = iconCircle(color, { dark: colorScheme === "dark", calm: true });
  return (
    <View className="items-center justify-center" style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: look.circle }} accessibilityElementsHidden importantForAccessibility="no">
      <SolidIcon name={icon} size={Math.round(size * 0.56)} color={look.icon} />
    </View>
  );
}

const EVENT: Record<ForecastEvent["kind"], { icon: SolidIconKey; hue: Hue }> = {
  income: { icon: "arrow-down-left", hue: "green" },
  bill: { icon: "receipt", hue: "orange" },
  card: { icon: "credit-card", hue: "blue" },
  loan: { icon: "landmark", hue: "violet" },
};

export function EventMark({ kind, size }: { kind: ForecastEvent["kind"]; size?: number }) {
  const { icon, hue } = EVENT[kind] ?? EVENT.bill;
  return <Mark icon={icon} hue={hue} size={size} />;
}
