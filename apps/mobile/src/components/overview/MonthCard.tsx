import type { ReactNode } from "react";
import { View, Text, Pressable } from "react-native";
import { useRouter } from "@/lib/useAppRouter";
import { budgetRowState, type MonthContext, type MonthSummary } from "@tally/core/budgetView";
import { Card } from "@/components/ui/Card";
import { MoneyText } from "@/components/ui/MoneyText";
import { SplitMoney } from "@/components/ui/SplitMoney";
import { fmtBudget, toneColorFor } from "@/components/budgets/BudgetRowItem";
import { usePrivacy } from "@/lib/PrivacyContext";
import { hairline } from "@/theme/colors";
import { useThemeColors } from "@/theme/useThemeColors";
import { useRF } from "@/theme/responsiveFont";

function deltaLabel(current: number, prior: number | undefined): string | undefined {
  if (!prior) return undefined;
  const pct = Math.round((Math.abs(current - prior) / Math.abs(prior)) * 100);
  return `${current >= prior ? "+" : "-"}${pct}% vs last month`;
}

/**
 * This month in one card: everything spent, then the budget's own bar and
 * what's left of it. Both budget figures cover budgeted categories only, as
 * on Budgets, so the two screens say the same "left"; spending outside them
 * is named beside it. Same bar rules as a budget row, no pace verdict. Then
 * income and what's left of it so far. Income and Saved mask with the privacy toggle (Saved would
 * reveal income); Spent and the budget don't. `footer` closes the card --
 * Overview puts Investments and Credit used there (StatPair `inCard`), so
 * the month's money is one card rather than two.
 */
export function MonthCard({
  spend,
  income,
  priorIncome,
  budgets,
  daysElapsed,
  daysInMonth,
  footer,
}: {
  spend: number;
  income: number;
  priorIncome?: number;
  /** @tally/core/budgetView monthSummary, the figures Budgets leads with. */
  budgets: MonthSummary | null;
  daysElapsed: number;
  daysInMonth: number;
  footer?: ReactNode;
}) {
  const router = useRouter();
  const colors = useThemeColors();
  const rf = useRF();
  const { hidden } = usePrivacy();

  const ctx: MonthContext = { phase: "current", daysElapsed, daysInMonth };
  const total = budgets?.budgeted ?? 0;
  const budgetSpent = budgets?.spent ?? 0;
  const budget = total > 0 ? budgetRowState({ amount: total, rolloverFromPrior: 0, isFixedAmount: false, spend: budgetSpent }, ctx, fmtBudget) : null;
  const unbudgeted = budget ? Math.max(0, spend - budgetSpent) : 0;
  const saved = income - spend;
  const fill = budget?.barTone === "warning" ? colors.marigold : colors["brand-fill"];

  return (
    <View className="gap-3">
      <View className="flex-row items-baseline justify-between">
        <Text className="font-ui-semibold text-text" style={{ fontSize: rf(18) }} accessibilityRole="header">This month</Text>
        <Text className="font-ui text-text-3" style={{ fontSize: rf(13) }}>Day {daysElapsed} of {daysInMonth}</Text>
      </View>
      <Card className="p-5">
        <View className="flex-row items-end justify-between gap-3">
          <View className="gap-1.5 flex-shrink">
            <Text className="font-ui-medium text-text-2" style={{ fontSize: rf(12) }}>Spent</Text>
            <SplitMoney cents={spend} mask={false} size={30} centsSize={18} lineHeight={34} />
          </View>
          {unbudgeted > 0 && <Text className="font-ui text-text-3 pb-1" style={{ fontSize: rf(13) }}>{fmtBudget(unbudgeted)} not budgeted</Text>}
        </View>

        {budget ? (
          <View className="mt-3.5">
            <View className="h-2 rounded-full bg-sunken flex-row overflow-hidden">
              <View style={{ width: `${budget.fillPct * 100}%`, backgroundColor: fill }} />
              {budget.overPct > 0 && <View style={{ width: `${budget.overPct * 100}%`, backgroundColor: colors.negative }} />}
            </View>
            <View className="flex-row flex-wrap justify-between mt-2.5" style={{ columnGap: 12 }}>
              <Text className="font-ui text-text-3" style={{ fontSize: rf(12) }}>{fmtBudget(budgetSpent)} of {fmtBudget(total)} budget</Text>
              <Text className="font-ui" style={{ fontSize: rf(12), color: toneColorFor(colors, budget.labelTone === "default" ? "muted" : budget.labelTone) }}>
                {budget.label}
              </Text>
            </View>
          </View>
        ) : (
          <Pressable onPress={() => router.push("/(tabs)/budgets")} hitSlop={8} className="mt-3 self-start" accessibilityRole="link">
            <Text className="font-ui-semibold text-brand" style={{ fontSize: rf(14) }}>Set a budget</Text>
          </Pressable>
        )}

        <View className="mt-4 pt-4 flex-row gap-3" style={{ borderTopWidth: 1, borderTopColor: hairline(colors) }}>
          <View className="flex-1 gap-1.5">
            <Text className="font-ui-medium text-text-2" style={{ fontSize: rf(12) }}>Income</Text>
            <MoneyText cents={income} className="font-ui-semibold text-text" style={{ fontSize: rf(18) }} numberOfLines={1} adjustsFontSizeToFit />
            {deltaLabel(income, priorIncome) && <Text className="font-ui text-text-3" style={{ fontSize: rf(12) }} numberOfLines={1}>{deltaLabel(income, priorIncome)}</Text>}
          </View>
          <View className="flex-1 gap-1.5">
            <Text className="font-ui-medium text-text-2" style={{ fontSize: rf(12) }}>Saved so far</Text>
            <MoneyText
              cents={saved}
              signed
              className="font-ui-semibold"
              // Mid-month, spending before payday is normal, so a negative figure stays plain text rather than red.
              style={{ fontSize: rf(18), color: saved >= 0 ? colors.positive : colors.text }}
              numberOfLines={1}
              adjustsFontSizeToFit
            />
            {!hidden && income <= 0 && <Text className="font-ui text-text-3" style={{ fontSize: rf(12) }} numberOfLines={1}>No income yet this month</Text>}
            {!hidden && income > 0 && saved >= 0 && <Text className="font-ui text-text-3" style={{ fontSize: rf(12) }} numberOfLines={1}>{Math.round((saved / income) * 100)}% of income</Text>}
          </View>
        </View>
        {footer}
      </Card>
    </View>
  );
}
