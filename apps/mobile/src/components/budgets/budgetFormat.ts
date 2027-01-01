import { formatCents } from "@tally/core/money";
import type { LabelTone } from "@tally/core/budgetView";
import type { useThemeColors } from "@/theme/useThemeColors";

/** Budget figures always show cents, like every other amount in the app. */
export function fmtBudget(c: number): string {
  return formatCents(c);
}

export function toneColorFor(colors: ReturnType<typeof useThemeColors>, tone: LabelTone): string {
  return tone === "warning" ? colors.warning! : tone === "negative" ? colors.negative! : tone === "positive" ? colors.positive! : tone === "muted" ? colors["text-3"]! : colors.text!;
}
