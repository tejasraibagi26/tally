import { View, Text, Pressable } from "react-native";
import { ChevronLeft, ChevronRight, Play } from "lucide-react-native";
import { SkeletonList } from "@/components/ui/Skeleton";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useColorScheme } from "nativewind";
import { formatCents, formatPercent } from "@tally/core/money";
import { latestCompleteYear, yearTitle, type YearReview } from "@tally/core/yearReview";
import { useLocalSearchParams } from "expo-router";
import { yearStory, yearStoryKey } from "@tally/core/yearStory";
import { apiGet, apiPost } from "@/lib/api";
import { useAccountProfile } from "@/lib/queries/account";
import { YearStory } from "@/components/year/YearStory";
import { Card } from "@/components/ui/Card";
import { MoneyText } from "@/components/ui/MoneyText";
import { NotLoaded } from "@/components/ui/NotLoaded";
import { TitledScroll } from "@/components/ui/LargeTitle";
import { useScreenContentTop } from "@/components/ui/ScreenHeader";
import { useThemeColors } from "@/theme/useThemeColors";
import { tight, useRF } from "@/theme/responsiveFont";
import { todayISO } from "@/lib/today";
import { chartSeries } from "@/theme/colors";

// Native port of web's app/(app)/year-in-review/page.tsx, from GET
// /api/year-in-review (apps/web/lib/yearReview.ts): the same sections in
// one column. The latest year plays as a story the first time it's opened
// (YearStory; once per account, shared with web), then from "Play the story".

function shortDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

function Tile({ label, children, sub }: { label: string; children: React.ReactNode; sub?: React.ReactNode }) {
  const rf = useRF();
  return (
    <Card className="p-4 gap-1.5 flex-1">
      <Text className="font-ui-medium text-text-3" style={{ fontSize: rf(12) }}>{label}</Text>
      {children}
      {sub && <Text className="font-ui text-text-2" style={{ fontSize: rf(13) }}>{sub}</Text>}
    </Card>
  );
}

export default function YearInReviewScreen() {
  const rf = useRF();
  const colors = useThemeColors();
  const contentTop = useScreenContentTop();
  // Whole years only: the latest finished year, and back from there.
  const lastYear = latestCompleteYear(todayISO());
  const { year: asked } = useLocalSearchParams<{ year?: string }>();
  const [year, setYear] = useState(() => (Number(asked) >= 2000 && Number(asked) <= lastYear ? Number(asked) : lastYear));
  const q = useQuery({ queryKey: ["year-in-review", year], queryFn: () => apiGet<YearReview>(`/api/year-in-review?year=${year}`) });
  const r = q.data;
  const queryClient = useQueryClient();
  const seen = useAccountProfile().data?.seenAnnouncements;
  const [playing, setPlaying] = useState(false);
  const offered = useRef(false);
  const storyKey = yearStoryKey(year);
  const hasStory = r != null && yearStory(r).length > 0;
  useEffect(() => {
    // Waits for the account, and never nags if the server doesn't send the list.
    if (offered.current || !hasStory || !seen || year !== lastYear) return;
    offered.current = true;
    if (!seen.includes(storyKey)) setPlaying(true);
  }, [hasStory, seen, year, lastYear, storyKey]);
  function closeStory() {
    setPlaying(false);
    if (year !== lastYear || seen?.includes(storyKey)) return;
    apiPost("/api/announcements/seen", { key: storyKey })
      .then(() => queryClient.invalidateQueries({ queryKey: ["account"] }))
      .catch(() => {});
  }
  const { colorScheme } = useColorScheme();
  const series = chartSeries[colorScheme === "dark" ? "dark" : "light"];
  const figure = { fontSize: rf(26), lineHeight: rf(30), letterSpacing: tight(26) };

  const heroBody = r && (
    <View className="gap-2">
      <Text className="font-ui-medium text-text-3" style={{ fontSize: rf(12) }}>Net worth {r.inProgress ? "so far this year" : `in ${r.year}`}</Text>
      {r.netWorth ? (
        <>
          <MoneyText cents={r.netWorth.change} signed className={`font-display ${r.netWorth.change >= 0 ? "text-text" : "text-negative"}`} style={{ fontSize: rf(40), letterSpacing: tight(40), lineHeight: rf(44) }} />
          <Text className="font-ui text-text-2" style={{ fontSize: rf(14) }}>
            From <MoneyText cents={r.netWorth.start} className="text-text-2" style={{ fontSize: rf(14) }} /> {r.netWorth.fromJan1 ? "on Jan 1" : `on ${shortDate(r.netWorth.startDate)}, when tracking began,`} to <MoneyText cents={r.netWorth.now} className="text-text-2" style={{ fontSize: rf(14) }} />.
          </Text>
        </>
      ) : (
        <Text className="font-ui text-text-2" style={{ fontSize: rf(14) }}>No net worth history for {r.year} yet.</Text>
      )}
      {r.goal && (
        <Text className="font-ui text-text" style={{ fontSize: rf(14) }}>
          {r.goal.net >= r.goal.target ? "You reached your " : "You finished "}
          <MoneyText cents={r.goal.net >= r.goal.target ? r.goal.target : r.goal.target - r.goal.net} className="text-text" style={{ fontSize: rf(14) }} />
          {r.goal.net >= r.goal.target ? ` goal${r.goal.reachedOn ? ` on ${shortDate(r.goal.reachedOn)}` : ""}.` : ` short of your goal, ${Math.floor(r.goal.progress * 100)}% of the way.`}
        </Text>
      )}
    </View>
  );

  const maxSpend = Math.max(1, ...(r?.months.map((m) => m.spend) ?? [1]));

  const years = (
    <View className="flex-row gap-4">
      <Pressable onPress={() => setYear(year - 1)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Show ${year - 1}`} className="flex-row items-center gap-0.5">
        <ChevronLeft size={16} color={colors.brand} strokeWidth={1.75} />
        <Text className="font-ui-semibold text-brand" style={{ fontSize: rf(14) }}>{year - 1}</Text>
      </Pressable>
      {year < lastYear && (
        <Pressable onPress={() => setYear(year + 1)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Show ${year + 1}`} className="flex-row items-center gap-0.5">
          <Text className="font-ui-semibold text-brand" style={{ fontSize: rf(14) }}>{year + 1}</Text>
          <ChevronRight size={16} color={colors.brand} strokeWidth={1.75} />
        </Pressable>
      )}
    </View>
  );

  return (
    <View className="flex-1 bg-canvas" style={{ paddingTop: contentTop }}>
      <TitledScroll title={r ? `Your ${yearTitle(r)}` : `Your ${year}`} action={years} className="flex-1" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 16, paddingBottom: 40 }}>
        {q.isError && !r ? (
          <NotLoaded onRetry={q.refetch} />
        ) : q.isLoading || !r ? (
          <SkeletonList rows={6} avatar={false} />
        ) : r.months.length === 0 ? (
          <Text className="font-ui text-text-2 px-1" style={{ fontSize: rf(14) }}>Nothing recorded for {r.year}.</Text>
        ) : (
          <>
            <View className="flex-row items-center justify-between px-1">
              <Text className="font-ui text-text-3" style={{ fontSize: rf(13) }}>{r.transactionCount.toLocaleString("en-US")} transactions</Text>
              {hasStory && (
                <Pressable onPress={() => setPlaying(true)} hitSlop={10} accessibilityRole="button" className="flex-row items-center gap-1.5 rounded-full bg-brand-subtle px-3.5 py-2 active:opacity-80">
                  <Play size={14} color={colors.brand} strokeWidth={2.25} />
                  <Text className="font-ui-semibold text-brand" style={{ fontSize: rf(14) }}>Play the story</Text>
                </Pressable>
              )}
            </View>
            <Card className="p-5">{heroBody}</Card>

            <View className="flex-row gap-3">
              <Tile label="Money in">
                <MoneyText cents={r.income} className="font-display text-text" style={figure} />
              </Tile>
              <Tile label="Money out" sub={r.spendChange != null ? `${formatPercent(Math.abs(r.spendChange))} ${r.spendChange >= 0 ? "more" : "less"} than ${r.year - 1}` : undefined}>
                <MoneyText cents={r.spend} mask={false} className="font-display text-text" style={figure} />
              </Tile>
            </View>
            <Tile label={r.saved >= 0 ? "Saved" : "Spent more than came in"} sub={r.savingsRate != null && r.saved >= 0 ? `${formatPercent(r.savingsRate)} of what came in` : undefined}>
              <MoneyText cents={Math.abs(r.saved)} className="font-display text-text" style={figure} />
            </Tile>

            <Card className="overflow-hidden">
              <Text className="font-display text-text px-5 pt-4" style={{ fontSize: rf(18) }}>Month by month</Text>
              {/* Bars run edge to edge; labels stay padded under them. */}
              <View className="flex-row items-end mt-3" style={{ height: 150, gap: 3 }}>
                {Array.from({ length: 12 }, (_, i) => {
                  const m = r.months[i];
                  const top = m && r.biggestMonth?.month === m.month;
                  return (
                    <View key={i} className="flex-1 h-full justify-end">
                      {m && <View style={{ height: `${Math.max(2, (m.spend / maxSpend) * 100)}%`, backgroundColor: top ? colors.marigold ?? colors.warning : series[0], borderTopLeftRadius: 5, borderTopRightRadius: 5 }} />}
                    </View>
                  );
                })}
              </View>
              <View className="flex-row px-1 py-2" style={{ gap: 3, borderTopWidth: 1, borderTopColor: colors.border }}>
                {Array.from({ length: 12 }, (_, i) => (
                  <Text key={i} className="flex-1 text-center font-ui text-text-3" style={{ fontSize: rf(12) }}>
                    {new Date(Date.UTC(r.year, i, 1)).toLocaleDateString("en-US", { month: "narrow", timeZone: "UTC" })}
                  </Text>
                ))}
              </View>
            </Card>

            <Card className="p-5 gap-3.5">
              <Text className="font-display text-text" style={{ fontSize: rf(18) }}>Where it went</Text>
              {r.topCategories.map((c, i) => (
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

            <Card className="p-5 gap-3">
              <Text className="font-display text-text" style={{ fontSize: rf(18) }}>Top places</Text>
              {r.topMerchants.map((m, i) => (
                <View key={m.key} className="flex-row items-center gap-3">
                  <View className="items-center justify-center rounded-control" style={{ width: 32, height: 32, backgroundColor: colors.sunken }}>
                    <Text className="font-display text-text" style={{ fontSize: rf(14) }}>{i + 1}</Text>
                  </View>
                  <View className="flex-1 min-w-0">
                    <Text className="font-ui text-text" style={{ fontSize: rf(14) }} numberOfLines={1}>{m.label}</Text>
                    {m.count != null && <Text className="font-ui text-text-3" style={{ fontSize: rf(12) }}>{m.count} time{m.count === 1 ? "" : "s"}</Text>}
                  </View>
                  <Text className="font-num text-text" style={{ fontSize: rf(14), letterSpacing: tight(14), fontVariant: ["tabular-nums"] }}>{formatCents(m.total)}</Text>
                </View>
              ))}
            </Card>

            {r.bestMonth && (
              <Tile label="Best month for saving" sub={<><MoneyText cents={r.bestMonth.saved} className="text-text-2" style={{ fontSize: rf(13) }} /> kept</>}>
                <Text className="font-display text-text" style={figure}>{r.bestMonth.label}</Text>
              </Tile>
            )}
            <View className="flex-row gap-3">
              <Tile label="Biggest month" sub={r.biggestMonth ? `${formatCents(r.biggestMonth.spend)} spent` : "Once a month has finished"}>
                <Text className="font-display text-text" style={figure}>{r.biggestMonth?.label ?? "—"}</Text>
              </Tile>
              <Tile label="Calmest month" sub={r.calmestMonth ? `${formatCents(r.calmestMonth.spend)} spent` : "Once two have finished"}>
                <Text className="font-display text-text" style={figure}>{r.calmestMonth?.label ?? "—"}</Text>
              </Tile>
            </View>
            <Tile label="Subscriptions" sub={`${r.subscriptions.activeCount} active, at today's prices`}>
              <Text className="font-display text-text" style={figure}>
                {formatCents(r.subscriptions.yearlyTotal)}
                <Text className="font-ui text-text-2" style={{ fontSize: rf(14) }}> a year</Text>
              </Text>
            </Tile>
          </>
        )}
      </TitledScroll>
      {r && hasStory && <YearStory review={r} visible={playing} onClose={closeStory} />}
    </View>
  );
}
