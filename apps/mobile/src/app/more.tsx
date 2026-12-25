import { View, Text, Pressable, Platform } from "react-native";
import { useRouter, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Repeat, TrendingUp, TrendingDown, Settings, LogOut, ChevronRight, CreditCard, Banknote, Target, Tag, Wand2 } from "lucide-react-native";
import { formatCents } from "@tally/core/money";
import { billsMonthlyTotal } from "@tally/core/subscriptionMath";
import { useAuth } from "@/lib/AuthContext";
import { confirmSignOut } from "@/lib/confirmSignOut";
import { GOAL_STATUS, usePrivateMoney } from "@/lib/goalCopy";
import { useGoal } from "@/lib/queries/goals";
import { useHoldings } from "@/lib/queries/investments";
import { useLiabilities } from "@/lib/queries/liabilities";
import { useSubscriptions } from "@/lib/queries/subscriptions";
import { useThemeColors } from "@/theme/useThemeColors";
import { hairline, withAlpha } from "@/theme/colors";
import { useRF } from "@/theme/responsiveFont";
import { APP_VERSION, BUILD_SHA } from "@/lib/version";
import { SHEET_CARD, SHEET_WASH } from "@/components/ui/nativeBlur";

function Row({
  icon,
  label,
  value,
  onPress,
  destructive,
  colors,
}: {
  icon: React.ReactNode;
  label: string;
  /** The row's own headline, when it's already loaded. */
  value?: string | null;
  onPress: () => void;
  destructive?: boolean;
  colors: ReturnType<typeof useThemeColors>;
}) {
  const rf = useRF();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={value ? `${label}, ${value}` : label} className="flex-row items-center justify-between px-4 py-3.5 active:opacity-70">
      <View className="flex-row items-center gap-3">
        {icon}
        <Text className="font-ui-medium" style={{ color: destructive ? colors.negative : colors.text, fontSize: rf(15) }}>
          {label}
        </Text>
      </View>
      <View className="flex-row items-center gap-1.5 flex-shrink">
        {value && <Text className="font-ui text-text-2" style={{ fontSize: rf(13.5), fontVariant: ["tabular-nums"] }} numberOfLines={1}>{value}</Text>}
        {!destructive && <ChevronRight size={16} color={colors["text-3"]} />}
      </View>
    </Pressable>
  );
}

// This screen is presented as a content-sized bottom sheet (see _layout.tsx's
// sheetAllowedDetents: "fitToContents") -- rows navigate by closing the sheet
// first, then pushing the destination, so e.g. Investments opens as a plain
// push from (tabs) instead of nesting inside this sheet's own presentation
// context (which would otherwise carry its rounded-sheet chrome along too).
export default function MoreScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { logout } = useAuth();
  const rf = useRF();
  const money = usePrivateMoney();
  const whole = (s: string) => s.replace(/\.\d\d$/, "");
  const goal = useGoal().data?.projection;
  const holdings = useHoldings().data;
  const utilization = useLiabilities().data?.utilization?.utilization;
  const bills = billsMonthlyTotal(useSubscriptions().data?.streams ?? []).total;
  const soft = { borderTopWidth: 1, borderTopColor: hairline(colors) };
  const ios = Platform.OS === "ios";
  // On iOS the cards sit on the glass, a touch see-through (SHEET_CARD).
  const card = ios ? { backgroundColor: withAlpha(colors["surface-2"]!, SHEET_CARD) } : undefined;
  const caption = { fontSize: rf(13) };

  function go(href: Href) {
    router.back();
    router.push(href);
  }

  return (
    // The sheet is sized from MORE_SHEET_CONTENT_HEIGHT (lib/moreSheet.ts, via _layout.tsx's
    // sheetAllowedDetents), not sized to this content -- without flex-1 here,
    // this View is only as tall as its own rows, and the native sheet's own
    // (light, even in dark mode) background shows through as a bar below it.
    // iOS: the system sheet's glass (contentStyle is clear in _layout.tsx)
    // under the same wash as every other sheet (SHEET_WASH). Android stays solid.
    <View
      className={ios ? "flex-1 px-5" : "flex-1 bg-surface px-5"}
      style={{ paddingTop: 22, paddingBottom: (ios ? 0 : insets.bottom) + 16, backgroundColor: ios ? withAlpha(colors.raised!, SHEET_WASH) : undefined }}
    >
      <View className="mb-3 px-1">
        <Text className="font-ui-semibold text-text" style={{ fontSize: rf(18) }} accessibilityRole="header">More</Text>
      </View>
      {/* Same order, names and icons as web's side nav (Your money → What
          you have → Plan ahead), collapsed into one card: five headings over
          a row or two each read as empty.
          Account actions get their own card, like web's footer. */}
      <View className="gap-2">
        <Text className="font-ui-medium text-text-3 px-1" style={caption}>Your money</Text>
        <View className={ios ? "rounded-card border border-border overflow-hidden" : "rounded-card bg-surface-2 border border-border overflow-hidden"} style={card}>
          <Row icon={<TrendingDown size={19} color={colors["text-2"]} strokeWidth={1.75} />} label="Forecast" onPress={() => go("/forecast" as Href)} colors={colors} />
          <View style={soft}>
            <Row icon={<Repeat size={19} color={colors["text-2"]} strokeWidth={1.75} />} label="Bills" value={bills > 0 ? `${whole(formatCents(Math.round(bills)))} a month` : null} onPress={() => go("/subscriptions")} colors={colors} />
          </View>
          <View style={soft}>
            <Row icon={<Tag size={19} color={colors["text-2"]} strokeWidth={1.75} />} label="Tags" onPress={() => go("/tags" as Href)} colors={colors} />
          </View>
          <View style={soft}>
            <Row icon={<Wand2 size={19} color={colors["text-2"]} strokeWidth={1.75} />} label="Rules" onPress={() => go("/rules" as Href)} colors={colors} />
          </View>
          <View style={soft}>
            <Row icon={<TrendingUp size={19} color={colors["text-2"]} strokeWidth={1.75} />} label="Investments" value={holdings && holdings.holdings.length > 0 ? whole(money(holdings.value)) : null} onPress={() => go("/investments")} colors={colors} />
          </View>
          <View style={soft}>
            <Row icon={<CreditCard size={19} color={colors["text-2"]} strokeWidth={1.75} />} label="Credit cards" value={utilization != null ? `${Math.round(utilization * 100)}% used` : null} onPress={() => go("/cards" as Href)} colors={colors} />
          </View>
          <View style={soft}>
            <Row icon={<Banknote size={19} color={colors["text-2"]} strokeWidth={1.75} />} label="Loans" onPress={() => go("/loans" as Href)} colors={colors} />
          </View>
          <View style={soft}>
            <Row icon={<Target size={19} color={colors["text-2"]} strokeWidth={1.75} />} label="Goals" value={goal && goal.status !== "unknown" ? GOAL_STATUS[goal.status].label : null} onPress={() => go("/goals" as Href)} colors={colors} />
          </View>
        </View>
      </View>

      <View className="gap-2 mt-5">
        <Text className="font-ui-medium text-text-3 px-1" style={caption}>Account</Text>
        <View className={ios ? "rounded-card border border-border overflow-hidden" : "rounded-card bg-surface-2 border border-border overflow-hidden"} style={card}>
          <Row icon={<Settings size={19} color={colors["text-2"]} strokeWidth={1.75} />} label="Settings" onPress={() => go("/settings")} colors={colors} />
          <View style={soft}>
            <Row icon={<LogOut size={19} color={colors.negative} strokeWidth={1.75} />} label="Sign out" destructive onPress={() => confirmSignOut(logout)} colors={colors} />
          </View>
        </View>
      </View>

      {/* The only way into the changelog -- tapping the build line. Kept as
          quiet as before; the trailing "Changelog" is the only hint. */}
      <View className="items-center mt-4">
        <Pressable onPress={() => go("/changelog")} hitSlop={12} accessibilityRole="link" accessibilityLabel={`Version ${APP_VERSION}, open changelog`}>
          <Text
            className="text-text-3"
            style={{ fontFamily: "JetBrainsMono", letterSpacing: 0.2, fontSize: rf(12) }}
          >
            Build v{APP_VERSION} · {BUILD_SHA} · Changelog
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
