import type { BudgetTone } from "@tally/core/budgetStatus";
import { withAlpha } from "@/theme/colors";
import type { useThemeColors } from "@/theme/useThemeColors";

/**
 * A budget bar's colour says one thing everywhere: how the budget is doing.
 * Brand on track, marigold ahead of pace, red over. A settled bar (a fixed
 * bill, or a month that isn't this one) has no verdict, so it's grey. Same
 * as web's BudgetsGoalView.
 */
export function budgetFill(colors: ReturnType<typeof useThemeColors>, tone: BudgetTone): string {
  if (tone === "settled") return withAlpha(colors["text-3"]!, 0.55);
  return tone === "over" ? colors.negative! : tone === "ahead" ? colors.marigold! : colors["brand-fill"]!;
}
