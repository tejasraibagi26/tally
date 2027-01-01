import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Bleed } from "@/components/ui/Bleed";
import type { CashFlowMonth } from "@/lib/queries/cashflow";
import { useThemeColors } from "@/theme/useThemeColors";
import { tight, useRF } from "@/theme/responsiveFont";
import { formatCents } from "@tally/core/money";
import { GUTTER, LABEL_MAX, monthName, shortMonth, usePrivateCents } from "./ui";

const HEIGHT = 170;

/** Six months across the card, one picked: `bar` draws a month, the facts below follow the pick. */
function Months<T extends { month: string }>({ months, bar, facts }: { months: T[]; bar: (m: T) => React.ReactNode; facts: (m: T, last: boolean) => React.ReactNode }) {
  const [picked, setOn] = useState<string | null>(null);
  const rf = useRF();
  const i = Math.max(0, picked == null ? months.length - 1 : months.findIndex((m) => m.month === picked));
  const m = months[i];
  if (!m) return null;
  return (
    <>
      <Bleed inset={GUTTER}>
        <View className="mt-5">
          <View className="flex-row px-2">
            {months.map((x, k) => (
              <Pressable key={x.month} onPress={() => setOn(x.month)} className="flex-1" accessibilityRole="button" accessibilityState={{ selected: k === i }} accessibilityLabel={`${monthName(x.month)}, show its amounts`}>
                <View style={{ height: HEIGHT, marginHorizontal: "17%" }}>{bar(x)}</View>
                <Text maxFontSizeMultiplier={LABEL_MAX} className={`text-center mt-1.5 ${k === i ? "font-ui-semibold text-text" : "font-ui text-text-3"}`} style={{ fontSize: rf(13) }}>{shortMonth(x.month)}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </Bleed>
      <View className="mt-3" accessibilityLiveRegion="polite">{facts(m, i === months.length - 1)}</View>
    </>
  );
}

function Fact({ mark, name, amount, strong }: { mark?: "one" | "two"; name: string; amount: string; strong?: boolean }) {
  const colors = useThemeColors();
  const rf = useRF();
  return (
    <View className="flex-row items-center gap-2" style={{ minHeight: 32 }} accessible accessibilityLabel={`${name}, ${amount}`}>
      {mark && <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: mark === "one" ? colors["brand-fill"] : colors["chart-2"] }} />}
      <Text className={`flex-1 ${strong ? "font-ui-semibold text-text" : "font-ui text-text-3"}`} style={{ fontSize: rf(15) }}>{name}</Text>
      <Text className={strong ? "font-ui-semibold text-text" : "font-ui text-text"} style={{ fontSize: rf(15), letterSpacing: tight(15), fontVariant: ["tabular-nums"] }}>{amount}</Text>
    </View>
  );
}

const up = (v: number | null) => Math.max(0, v ?? 0);
/** Money in beside money out, by month. */
export function MoneyInOut({ months }: { months: CashFlowMonth[] }) {
  const colors = useThemeColors();
  const money = usePrivateCents();
  const top = Math.max(...months.flatMap((m) => [m.income, m.spend]), 1);
  const bar = (v: number, color: string) => <View className="flex-1" style={{ height: Math.max(2, (up(v) / top) * HEIGHT), borderRadius: 3, backgroundColor: color }} />;
  return (
    <Months
      months={months}
      bar={(m) => <View className="flex-1 flex-row items-end gap-0.5">{bar(m.income, colors["brand-fill"]!)}{bar(m.spend, colors["chart-2"]!)}</View>}
      facts={(m, last) => (
        <>
          <Fact strong name={`${monthName(m.month)}${last ? " so far" : ""}`} amount={money(m.income - m.spend, true)} />
          <Fact mark="one" name="Money in" amount={money(m.income)} />
          <Fact mark="two" name="Money out" amount={formatCents(m.spend)} />
        </>
      )}
    />
  );
}
