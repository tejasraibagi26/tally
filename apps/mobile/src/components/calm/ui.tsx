import { useRef, type ReactNode } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { useScrollToTop, type Href } from "expo-router";
import { ChevronRight, Ellipsis, Eye, EyeOff, type LucideIcon } from "lucide-react-native";
import { formatCents } from "@tally/core/money";
import { Card } from "@/components/ui/Card";
import { NativeIconButton } from "@/components/ui/NativeIconButton";
import { StatusBarFade } from "@/components/ui/StatusBarFade";
import { usePrivacy } from "@/lib/PrivacyContext";
import { useTabBarScroll } from "@/lib/tabBarScroll";
import { useRouter } from "@/lib/useAppRouter";
import { useTabBarBottomClearance } from "@/lib/useTabBarBottomClearance";
import { useTabContentTop } from "@/lib/tabScreen";
import { useThemeColors } from "@/theme/useThemeColors";
import { useRF } from "@/theme/responsiveFont";

/* Shared pieces of the new look's own screens: web's components/calm/ui.tsx. */

/** NativeWind's p-5 and px-5 (its rem is 14): the page edge and the padding inside a panel. */
export const GUTTER = 17.5;

/** Labels placed on a chart or beside fixed buttons stop growing here, before they run into each other. */
export const LABEL_MAX = 1.25;

const utc = (date: string, o: Intl.DateTimeFormatOptions) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { ...o, timeZone: "UTC" });
export const monthYear = (date: string) => utc(date, { month: "long", year: "numeric" });
export const shortMonthYear = (date: string) => utc(date, { month: "short", year: "numeric" });
export const monthName = (date: string) => utc(date, { month: "long" });
export const shortMonth = (date: string) => utc(date, { month: "short" });
export const shortDay = (date: string) => utc(date, { weekday: "short", month: "short", day: "numeric" });
export const monthDay = (date: string) => utc(date, { month: "short", day: "numeric" });

/** Formats an amount "hide amounts" masks: net worth, income and what was saved, never spending. */
export function usePrivateCents() {
  const { hidden } = usePrivacy();
  return (cents: number, signed = false) => (hidden ? "••••••" : formatCents(Math.round(cents), signed ? { signed: true } : undefined));
}

/** A tab's page: its name, hide amounts and More on top, then the content. */
export function CalmPage({ title, actions, refreshing, onRefresh, scrollEnabled = true, children }: { title: string; actions?: ReactNode; refreshing: boolean; onRefresh: () => void; scrollEnabled?: boolean; children: ReactNode }) {
  const scrollRef = useRef<ScrollView>(null);
  useScrollToTop(scrollRef);
  const tabBarScroll = useTabBarScroll();
  const top = useTabContentTop();
  const bottom = useTabBarBottomClearance();
  const colors = useThemeColors();
  return (
    <View className="flex-1 bg-canvas">
      <ScrollView
        ref={scrollRef}
        {...tabBarScroll}
        className="flex-1"
        showsVerticalScrollIndicator={false}
        scrollEnabled={scrollEnabled}
        contentContainerStyle={{ paddingTop: top, paddingHorizontal: GUTTER, paddingBottom: 28 + bottom, gap: 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand} />}
      >
        <CalmTop title={title} actions={actions} />
        {children}
      </ScrollView>
      <StatusBarFade />
    </View>
  );
}

export function CalmTop({ title, actions }: { title: string; actions?: ReactNode }) {
  const router = useRouter();
  const rf = useRF();
  const { hidden, toggle } = usePrivacy();
  return (
    <View className="flex-row items-center gap-2">
      <Text className="font-ui-semibold text-text flex-1" numberOfLines={1} maxFontSizeMultiplier={LABEL_MAX} style={{ fontSize: rf(18) }} accessibilityRole="header">{title}</Text>
      {actions}
      <NativeIconButton icon={hidden ? EyeOff : Eye} label={hidden ? "Show amounts" : "Hide amounts"} onPress={toggle} />
      <NativeIconButton icon={Ellipsis} iconSize={22} label="More" onPress={() => router.push("/more")} />
    </View>
  );
}

export function Panel({ title, action, lead, children }: { title: string; lead?: ReactNode; action?: ReactNode; children: ReactNode }) {
  const rf = useRF();
  return (
    <Card className="p-5">
      <View className="flex-row items-center justify-between gap-3">
        {lead}
        <Text className="font-ui-semibold text-text flex-1" style={{ fontSize: rf(18) }} accessibilityRole="header">{title}</Text>
        {action}
      </View>
      {children}
    </Card>
  );
}

/** The one answer a panel gives. */
export function Lead({ children, unit }: { children: ReactNode; unit?: string }) {
  const rf = useRF();
  return (
    <Text className="font-display text-text mt-2" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: rf(30), lineHeight: rf(37), letterSpacing: -0.6, fontVariant: ["tabular-nums"] }}>
      {children}
      {unit && <Text className="font-ui text-text-3" style={{ fontSize: rf(15), letterSpacing: 0 }}> {unit}</Text>}
    </Text>
  );
}

/** The biggest figure on a page, with what it is above it. */
export function Headline({ label, children }: { label: string; children: ReactNode }) {
  const rf = useRF();
  return (
    <View className="mt-1">
      <Text className="font-ui text-text-3" style={{ fontSize: rf(15) }}>{label}</Text>
      <Text className="font-display text-text" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: rf(44), lineHeight: rf(54), letterSpacing: -1.2, fontVariant: ["tabular-nums"] }}>{children}</Text>
    </View>
  );
}

export function Note({ children, className = "mt-0.5" }: { children: ReactNode; className?: string }) {
  const rf = useRF();
  return <Text className={`font-ui text-text-3 ${className}`} style={{ fontSize: rf(15), lineHeight: rf(21), fontVariant: ["tabular-nums"] }}>{children}</Text>;
}

export function Strong({ children, tone = "text-text" }: { children: ReactNode; tone?: "text-text" | "text-positive" | "text-warning" }) {
  return <Text className={`font-ui-semibold ${tone}`}>{children}</Text>;
}

export function Sub({ children }: { children: string }) {
  const rf = useRF();
  return <Text className="font-ui-semibold text-text mt-5 mb-1" style={{ fontSize: rf(15) }} accessibilityRole="header">{children}</Text>;
}

/** A link to another screen, in words. */
export function More({ href, children }: { href: string; children: string }) {
  const router = useRouter();
  const colors = useThemeColors();
  const rf = useRF();
  return (
    <Pressable onPress={() => router.push(href as Href)} hitSlop={{ top: 6, bottom: 6, left: 8, right: 8 }} accessibilityRole="link" className="flex-row items-center gap-0.5 self-start active:opacity-60" style={{ minHeight: 34 }}>
      <Text className="font-ui-semibold text-brand" style={{ fontSize: rf(15) }}>{children}</Text>
      <ChevronRight size={16} color={colors.brand} strokeWidth={1.75} style={{ marginRight: -4 }} />
    </Pressable>
  );
}

/** A list row that opens something: name and note on the left, the amount on the right. */
export function Row({ href, onPress, name, note, amount, unit, extra, lead, first }: { lead?: ReactNode; href?: string; onPress?: () => void; name: string; note?: string; amount?: string; unit?: string; extra?: ReactNode; first?: boolean }) {
  const router = useRouter();
  const colors = useThemeColors();
  const rf = useRF();
  return (
    <Pressable
      onPress={onPress ?? (() => router.push(href as Href))}
      accessibilityRole="button"
      accessibilityLabel={[name, note, amount && [amount, unit].filter(Boolean).join(" ")].filter(Boolean).join(", ")}
      className="flex-row items-center gap-3 py-3 active:opacity-60"
      style={{ minHeight: 64, borderTopWidth: first ? 0 : 1, borderTopColor: colors.border }}
    >
      {lead}
      <View className="flex-1">
        <Text className="font-ui-semibold text-text" style={{ fontSize: rf(16) }}>{name}</Text>
        {note && <Text className="font-ui text-text-3 mt-0.5" style={{ fontSize: rf(14), lineHeight: rf(19), fontVariant: ["tabular-nums"] }}>{note}</Text>}
      </View>
      {extra}
      {amount && (
        <View className="items-end">
          <Text className="font-ui-semibold text-text" style={{ fontSize: rf(16), fontVariant: ["tabular-nums"] }}>{amount}</Text>
          {unit && <Text className="font-ui text-text-3 mt-0.5" style={{ fontSize: rf(14) }}>{unit}</Text>}
        </View>
      )}
      <ChevronRight size={18} color={colors["text-3"]} strokeWidth={1.75} style={{ marginLeft: -4 }} />
    </Pressable>
  );
}

/** One dated line: what, when, how much. */
export function Line({ name, note, amount, lead, gain = false, onPress }: { name: string; note: string; amount: string; lead?: ReactNode; /** Money in. */ gain?: boolean; onPress?: () => void }) {
  const rf = useRF();
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? "button" : undefined} accessibilityLabel={`${name}, ${note}, ${amount}`} className="flex-row items-center gap-3 py-2 active:opacity-60" style={{ minHeight: 52 }}>
      {lead}
      <View className="flex-1">
        <Text className="font-ui text-text" style={{ fontSize: rf(16) }} numberOfLines={2}>{name}</Text>
        <Text className="font-ui text-text-3" style={{ fontSize: rf(13) }} numberOfLines={1}>{note}</Text>
      </View>
      <Text className={`font-ui ${gain ? "text-positive" : "text-text"}`} style={{ fontSize: rf(16), fontVariant: ["tabular-nums"] }}>{amount}</Text>
    </Pressable>
  );
}

/** The one line at the top of a page when something needs the user. */
export function Notice({ href, action, icon: Icon, children }: { href: string; action: string; icon: LucideIcon; children: string }) {
  const router = useRouter();
  const colors = useThemeColors();
  const rf = useRF();
  return (
    <Pressable onPress={() => router.push(href as Href)} accessibilityRole="button" accessibilityLabel={`${children}. ${action}`} className="flex-row items-center gap-2.5 active:opacity-60" style={{ minHeight: 44 }}>
      <Icon size={18} color={colors.brand} strokeWidth={1.75} />
      <Text className="font-ui text-text-2 flex-1" style={{ fontSize: rf(15) }}>{children}</Text>
      <Text className="font-ui-semibold text-brand" style={{ fontSize: rf(15) }}>{action}</Text>
    </Pressable>
  );
}

/** Parts of a whole, in brand then the chart's second colour. */
export function Meter({ parts, of, height = 6, color }: { parts: number[]; of: number; height?: number; /** The first part's, when it isn't brand. */ color?: string }) {
  const colors = useThemeColors();
  let left = 100;
  return (
    <View className="flex-row overflow-hidden bg-border" style={{ height, borderRadius: 4 }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {parts.map((v, i) => {
        const w = Math.min(left, of > 0 ? (Math.max(0, v) / of) * 100 : v > 0 ? 100 : 0);
        left -= w;
        return <View key={i} style={{ width: `${w}%`, backgroundColor: i === 0 ? (color ?? colors.brand) : colors["chart-2"] }} />;
      })}
    </View>
  );
}
