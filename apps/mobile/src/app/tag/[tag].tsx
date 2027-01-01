import { useState } from "react";
import { View, Text, Pressable } from "react-native";
import { Skeleton, SkeletonList } from "@/components/ui/Skeleton";
import { useLocalSearchParams, type Href } from "expo-router";
import { useRouter } from "@/lib/useAppRouter";
import { useColorScheme } from "nativewind";
import { formatCents, formatPercent } from "@tally/core/money";
import { Card } from "@/components/ui/Card";
import { MerchantAvatar } from "@/components/transactions/MerchantAvatar";
import { NotLoaded } from "@/components/ui/NotLoaded";
import { TitledScroll } from "@/components/ui/LargeTitle";
import { useScreenContentTop } from "@/components/ui/ScreenHeader";
import { useThemeColors } from "@/theme/useThemeColors";
import { tight, useRF } from "@/theme/responsiveFont";
import { chartSeries } from "@/theme/colors";
import { useTag } from "@/lib/queries/tags";

// Native port of web's app/(app)/tags/[tag]/page.tsx: one tag added up.

/** Shown before "Show all". */
const FIRST_TRANSACTIONS = 10;

function day(d: string, withYear = false): string {
  return new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: withYear ? "numeric" : undefined, timeZone: "UTC" });
}

export default function TagScreen() {
  const rf = useRF();
  const colors = useThemeColors();
  const router = useRouter();
  const [showAll, setShowAll] = useState(false);
  const contentTop = useScreenContentTop();
  const { colorScheme } = useColorScheme();
  const series = chartSeries[colorScheme === "dark" ? "dark" : "light"];
  const { tag: raw } = useLocalSearchParams<{ tag: string }>();
  const tag = decodeURIComponent(raw ?? "");
  const { data: s, isLoading, isError, refetch } = useTag(tag);

  const maxDay = Math.max(1, ...(s?.byDay.map((d) => d.total) ?? [1]));
  const span: { date: string; total: number }[] = [];
  if (s?.firstDate && s.days <= 120) {
    const by = new Map(s.byDay.map((d) => [d.date, d.total]));
    for (let i = 0; i < s.days; i++) {
      const d = new Date(Date.parse(`${s.firstDate}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10);
      span.push({ date: d, total: by.get(d) ?? 0 });
    }
  }
  const bars = span.length > 0 ? span : (s?.byDay ?? []);

  return (
    <View className="flex-1 bg-canvas" style={{ paddingTop: contentTop }}>
      <TitledScroll title={tag} className="flex-1" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 14, paddingBottom: 40 }}>
        {isError && !s ? (
          <NotLoaded onRetry={refetch} />
        ) : isLoading || !s ? (
          <>
            <Skeleton style={{ height: 36, width: 180, marginTop: 8 }} />
            <SkeletonList rows={5} />
          </>
        ) : (
          <>
            <Text className="font-ui text-text-2 px-1" style={{ fontSize: rf(14) }}>
              {s.firstDate && s.lastDate ? (s.firstDate === s.lastDate ? day(s.firstDate, true) : `${day(s.firstDate)} – ${day(s.lastDate, true)}`) : ""} · {s.count} transaction{s.count === 1 ? "" : "s"}
            </Text>
            {/* One card, a row each: a category's name needs the full width on a small phone. */}
            <Card className="px-5">
              <View className="gap-1.5 py-5">
                <Text className="font-ui-medium text-text-3" style={{ fontSize: rf(13) }}>Total</Text>
                <Text className="font-display text-text" style={{ fontSize: rf(36), letterSpacing: tight(36), lineHeight: rf(42), fontVariant: ["tabular-nums"] }} numberOfLines={1} adjustsFontSizeToFit>{formatCents(s.spend)}</Text>
                {s.income > 0 && <Text className="font-ui text-text-2" style={{ fontSize: rf(13) }}>{formatCents(s.income)} came back in</Text>}
              </View>
              {[
                { label: "Per day", value: s.perDay != null ? formatCents(s.perDay) : "—", note: `over ${s.days} day${s.days === 1 ? "" : "s"}` },
                { label: "Biggest share", value: s.byCategory[0]?.label ?? "—", note: s.byCategory[0] ? `${formatPercent(s.byCategory[0].share)} of it` : null },
              ].map((row) => (
                <View key={row.label} className="flex-row items-baseline justify-between gap-5 py-3.5" style={{ borderTopWidth: 1, borderTopColor: colors.border }}>
                  <Text className="font-ui-medium text-text-3" style={{ fontSize: rf(13) }}>{row.label}</Text>
                  <View className="flex-1 items-end">
                    <Text className="font-ui-semibold text-text text-right" style={{ fontSize: rf(17), lineHeight: rf(22), fontVariant: ["tabular-nums"] }}>{row.value}</Text>
                    {row.note && <Text className="font-ui text-text-2" style={{ fontSize: rf(13) }}>{row.note}</Text>}
                  </View>
                </View>
              ))}
            </Card>

            {bars.length > 1 && (
              <Card className="overflow-hidden">
                <Text className="font-display text-text px-5 pt-4" style={{ fontSize: rf(18) }}>Day by day</Text>
                {/* Bars run edge to edge; the date labels stay padded. */}
                <View className="flex-row items-end mt-3" style={{ height: 130, gap: 2 }}>
                  {bars.map((b) => (
                    <View key={b.date} className="flex-1 h-full justify-end">
                      {b.total > 0 && <View style={{ height: `${Math.max(3, (b.total / maxDay) * 100)}%`, backgroundColor: series[0], borderTopLeftRadius: 3, borderTopRightRadius: 3 }} />}
                    </View>
                  ))}
                </View>
                <View className="flex-row justify-between px-4 py-2" style={{ borderTopWidth: 1, borderTopColor: colors.border }}>
                  <Text className="font-ui text-text-3" style={{ fontSize: rf(12) }}>{day(bars[0]!.date)}</Text>
                  <Text className="font-ui text-text-3" style={{ fontSize: rf(12) }}>{day(bars.at(-1)!.date)}</Text>
                </View>
              </Card>
            )}

            <Card className="p-5 gap-3.5">
              <Text className="font-display text-text" style={{ fontSize: rf(18) }}>By category</Text>
              {s.byCategory.map((c, i) => (
                <View key={c.key} className="gap-1.5">
                  <View className="flex-row justify-between">
                    <Text className="font-ui text-text flex-1" style={{ fontSize: rf(14) }} numberOfLines={1}>{c.label}</Text>
                    <Text className="font-ui text-text" style={{ fontSize: rf(14), fontVariant: ["tabular-nums"] }}>
                      {formatCents(c.total)} <Text className="text-text-3">· {formatPercent(c.share)}</Text>
                    </Text>
                  </View>
                  <View className="rounded-full overflow-hidden" style={{ height: 8, backgroundColor: colors.sunken }}>
                    <View style={{ width: `${c.share * 100}%`, height: "100%", borderRadius: 999, backgroundColor: series[i % series.length] }} />
                  </View>
                </View>
              ))}
            </Card>

            {/* Optional: a self-hosted server older than web 2.32.0 doesn't send it. */}
            {(s.byTransaction?.length ?? 0) > 0 && (
              <Card className="overflow-hidden">
                <View className="flex-row items-baseline justify-between px-5 pt-4 pb-2">
                  <Text className="font-display text-text" style={{ fontSize: rf(18) }}>By transaction</Text>
                  <Text className="font-ui text-text-3" style={{ fontSize: rf(13) }}>Biggest first</Text>
                </View>
                {s.byTransaction.slice(0, showAll ? undefined : FIRST_TRANSACTIONS).map((t, i) => (
                  <Pressable
                    key={t.id}
                    onPress={() => router.push(`/transactions/${t.id}` as Href)}
                    accessibilityRole="button"
                    accessibilityLabel={`${t.name}, ${day(t.date)}, ${formatCents(Math.abs(t.amount))}${t.amount > 0 ? " back in" : ""}`}
                    className="flex-row items-center gap-3 px-5 py-3"
                    style={i > 0 ? { borderTopWidth: 1, borderTopColor: colors.border } : undefined}
                  >
                    <MerchantAvatar name={t.name} logoUrl={t.logoUrl} size={36} radius={10} fontSize={14} />
                    <View className="flex-1">
                      <Text className="font-ui-medium text-text" style={{ fontSize: rf(14) }} numberOfLines={1}>{t.name}</Text>
                      <Text className="font-ui text-text-3" style={{ fontSize: rf(13) }} numberOfLines={1}>{day(t.date)} · {t.categoryLabel}</Text>
                    </View>
                    <Text className={t.amount > 0 ? "font-ui text-positive" : "font-ui text-text"} style={{ fontSize: rf(14), fontVariant: ["tabular-nums"] }}>
                      {t.amount > 0 ? "+" : ""}{formatCents(Math.abs(t.amount))}
                    </Text>
                  </Pressable>
                ))}
                {!showAll && s.byTransaction.length > FIRST_TRANSACTIONS && (
                  <Pressable onPress={() => setShowAll(true)} accessibilityRole="button" className="px-5 py-3.5 items-center" style={{ borderTopWidth: 1, borderTopColor: colors.border }}>
                    <Text className="font-ui-semibold text-brand" style={{ fontSize: rf(14) }}>Show all {s.byTransaction.length}</Text>
                  </Pressable>
                )}
              </Card>
            )}
          </>
        )}
      </TitledScroll>
    </View>
  );
}
