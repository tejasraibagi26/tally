import { useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { AppState, View, Text, Pressable, Animated, PanResponder, Switch } from "react-native";
import { PillButton } from "@/components/ui/PillButton";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQueryClient } from "@tanstack/react-query";
import { formatCents } from "@tally/core/money";
import { CategoryPickerSheet } from "@/components/CategoryPickerSheet";
import { useReviewQueue, useReviewTransaction, type ReviewItem } from "@/lib/queries/transactions";
import { chartSeries } from "@/theme/colors";
import { useThemeColors } from "@/theme/useThemeColors";
import { TallyMarks } from "@/components/ui/TallyMarks";
import { tight, useRF } from "@/theme/responsiveFont";
import { useColorScheme } from "nativewind";
import { SheetError } from "@/components/ui/FormSheet";

const SWIPE_DISTANCE = 110;
/** How long the last pick can be undone before it's saved. */
const UNDO_MS = 5000;

interface Pick {
  item: ReviewItem;
  index: number;
  categoryId: string | null;
  categoryName: string | null;
  always: boolean;
}

/**
 * Review queue, one card at a time. Swipe right (or tap the first button)
 * confirms the guess; swipe left (or "Other…") opens the category picker;
 * Skip leaves it for later. A pick moves straight to the next card: it's
 * held for a few seconds so Undo can take it back whole (a rule included),
 * then saved in the background. "Always use … for <merchant>" makes the pick a
 * rule via PATCH /api/transactions/:id alwaysCategorizeMerchant.
 */
export default function ReviewScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const colors = useThemeColors();
  const rf = useRF();
  const queryClient = useQueryClient();
  const { colorScheme } = useColorScheme();
  const series = colorScheme === "dark" ? chartSeries.dark : chartSeries.light;
  const { data, isLoading, isError } = useReviewQueue();
  const review = useReviewTransaction();
  const [index, setIndex] = useState(0);
  const [done, setDone] = useState(0);
  const [always, setAlways] = useState(false);
  const [picking, setPicking] = useState(false);
  const [x] = useState(() => new Animated.Value(0));

  // The queue as it was on arrival: a refetch mid-way would shift the cards under the index.
  const [items, setItems] = useState<ReviewItem[]>([]);
  useEffect(() => {
    if (data) setItems((cur) => (cur.length > 0 ? cur : data.items));
  }, [data]);
  const [pending, setPending] = useState<Pick | null>(null);
  const [failed, setFailed] = useState<Pick[]>([]);
  const pendingRef = useRef<Pick | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const current = items[index];
  const total = items.length;
  const guess = current?.suggestions[0] ?? null;

  function next() {
    setIndex((i) => i + 1);
    setAlways(false);
    x.setValue(0);
  }

  function save(pick: Pick): Promise<unknown> {
    return review
      .mutateAsync({ id: pick.item.id, categoryId: pick.categoryId, always: pick.always })
      .catch(() => {
        setFailed((f) => [...f, pick]);
        setDone((d) => d - 1);
      });
  }

  /** Saves the pick still waiting out its Undo, if any. */
  function flush(): Promise<unknown> {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const pick = pendingRef.current;
    pendingRef.current = null;
    setPending(null);
    return pick ? save(pick) : Promise.resolve();
  }
  const flushRef = useRef(flush);
  useEffect(() => {
    flushRef.current = flush;
  });
  // Leaving the screen, or the app, saves it too.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") void flushRef.current();
    });
    return () => {
      sub.remove();
      void flushRef.current().finally(() => queryClient.invalidateQueries({ queryKey: ["transactions"] }));
    };
  }, [queryClient]);

  function resolve(categoryId: string | null, categoryName: string | null = null) {
    if (!current) return;
    void flush();
    const pick: Pick = { item: current, index, categoryId, categoryName, always: categoryId != null && always && !!current.merchantName };
    pendingRef.current = pick;
    setPending(pick);
    timer.current = setTimeout(() => void flushRef.current(), UNDO_MS);
    setDone((d) => d + 1);
    next();
  }

  function undo() {
    const pick = pendingRef.current;
    if (!pick) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    pendingRef.current = null;
    setPending(null);
    setDone((d) => d - 1);
    setIndex(pick.index);
    setAlways(pick.always);
    x.setValue(0);
  }

  function retryFailed() {
    const again = failed;
    setFailed([]);
    setDone((d) => d + again.length);
    again.forEach((pick) => void save(pick));
  }

  function finish() {
    // Leaving saves the last pick, then refreshes the lists (the cleanup above).
    router.back();
  }

  const swipeRef = useRef<((dir: "confirm" | "other") => void) | null>(null);
  // eslint-disable-next-line react-hooks/refs -- swipeRef is only read inside gesture handlers, at event time.
  const [responder] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderMove: (_e, g) => x.setValue(g.dx),
      onPanResponderRelease: (_e, g) => {
        if (g.dx > SWIPE_DISTANCE) {
          Animated.timing(x, { toValue: 500, duration: 160, useNativeDriver: true }).start(() => swipeRef.current?.("confirm"));
        } else if (g.dx < -SWIPE_DISTANCE) {
          Animated.spring(x, { toValue: 0, useNativeDriver: true }).start();
          swipeRef.current?.("other");
        } else {
          Animated.spring(x, { toValue: 0, useNativeDriver: true }).start();
        }
      },
    }),
  );
  // The responder is created once; it calls the latest handlers through this ref.
  useEffect(() => {
    swipeRef.current = (dir) => {
      if (dir === "confirm") {
        const first = current?.suggestions[0];
        if (first) resolve(first.categoryId, first.name);
        else {
          x.setValue(0);
          setPicking(true);
        }
      } else setPicking(true);
    };
  });

  const rotate = x.interpolate({ inputRange: [-300, 0, 300], outputRange: ["-8deg", "0deg", "8deg"] });

  return (
    <View className="flex-1 bg-sunken" style={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }}>
      <View className="flex-row items-center justify-between px-5 py-2">
        <Pressable onPress={finish} hitSlop={14} accessibilityRole="button">
          <Text className="font-ui-semibold text-brand" style={{ fontSize: rf(15) }}>Done</Text>
        </Pressable>
        <Text className="font-ui-semibold text-text" style={{ fontSize: rf(15) }}>{current ? `${index + 1} of ${total}` : "Review"}</Text>
        <Pressable onPress={next} disabled={!current} hitSlop={14} accessibilityRole="button" accessibilityState={{ disabled: !current }}>
          <Text className="font-ui-semibold" style={{ fontSize: rf(15), color: current ? colors.brand : colors["text-3"] }}>Skip</Text>
        </Pressable>
      </View>
      {total > 0 &&
        // Each one done adds a stroke; every fifth crosses.
        <View className="mx-5 my-2 h-7 justify-center">
          <TallyMarks count={Math.min(index, total)} height={26} color={colors.text!} accent={colors.brand!} />
        </View>}

      <View className="flex-1 justify-center px-5">
        {isLoading ? (
          <Skeleton style={{ height: 320, borderRadius: 12 }} />
        ) : isError && !data ? (
          <Text className="font-ui text-text-2 text-center" style={{ fontSize: rf(14) }}>{"Couldn't load transactions to review."}</Text>
        ) : !current ? (
          <View className="items-center gap-3">
            {done > 0 && <TallyMarks count={Math.max(done, 5)} height={44} color={colors.brand!} accent={colors.marigold!} />}
            <Text className="font-display text-text text-center" style={{ fontSize: rf(26) }}>All tallied.</Text>
            <Text className="font-ui text-text-2 text-center" style={{ fontSize: rf(14) }}>
              {done > 0 ? `${done} reviewed. New transactions show up here as they sync.` : "Nothing left to review."}
            </Text>
            <PillButton label="Done" onPress={finish} size="md" inline className="mt-2 self-center" />
          </View>
        ) : (
          <Animated.View {...responder.panHandlers} style={{ transform: [{ translateX: x }, { rotate }] }} className="rounded-[20px] bg-surface border-card border-ink p-5 gap-4">
            <View className="flex-row justify-between items-start gap-4">
              <View className="flex-1 gap-1">
                <Text className="font-ui-semibold text-text" style={{ fontSize: rf(18) }} numberOfLines={2}>{current.merchantName ?? current.name}</Text>
                <Text className="font-ui text-text-3" style={{ fontSize: rf(13) }}>
                  {new Date(`${current.postedDate}T00:00:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} · {current.accountName}
                  {current.isPending ? " · pending" : ""}
                </Text>
              </View>
              <Text className="font-display" style={{ fontSize: rf(20), letterSpacing: tight(20), color: current.amount > 0 ? colors.positive : colors.text, fontVariant: ["tabular-nums"] }}>
                {formatCents(current.amount, { signed: true })}
              </Text>
            </View>
            {guess && (
              <View className="flex-row items-center gap-2">
                <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: series[(guess.colorSlot - 1) % series.length] }} />
                <Text className="font-ui text-text-2 flex-1" style={{ fontSize: rf(15) }}>
                  {guess.reason === "current" ? "Tally's guess: " : "You've used "}
                  <Text className="font-ui-semibold text-text">{guess.name}</Text>
                </Text>
              </View>
            )}
            <View className="gap-2">
              {guess ? (
                <PillButton label={guess.reason === "current" ? "Looks right" : `Use ${guess.name}`} onPress={() => resolve(guess.categoryId, guess.name)} size="md" />
              ) : (
                <PillButton label="Choose a category" onPress={() => setPicking(true)} size="md" />
              )}
              {guess && (
                <View className="flex-row gap-2">
                  {current.suggestions.slice(1).map((s) => (
                    <Pressable key={s.categoryId} onPress={() => resolve(s.categoryId, s.name)} accessibilityRole="button" className="flex-1 h-11 rounded-full flex-row items-center justify-center gap-1.5 bg-brand-subtle px-3 active:opacity-70">
                      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: series[(s.colorSlot - 1) % series.length] }} />
                      <Text className="font-ui-medium text-brand flex-shrink" style={{ fontSize: rf(13) }} numberOfLines={1}>{s.name}</Text>
                    </Pressable>
                  ))}
                  <Pressable onPress={() => setPicking(true)} accessibilityRole="button" className="flex-1 h-11 rounded-full items-center justify-center active:opacity-70" style={{ borderWidth: 1, borderColor: colors["field-line"] }}>
                    <Text className="font-ui-medium text-text" style={{ fontSize: rf(13) }}>Other…</Text>
                  </Pressable>
                </View>
              )}
              {guess?.reason !== "current" && (
                <Pressable onPress={() => resolve(null)} accessibilityRole="button" className="h-11 rounded-full items-center justify-center active:opacity-70">
                  <Text className="font-ui-medium text-text-2" style={{ fontSize: rf(14) }}>Leave as is, mark reviewed</Text>
                </Pressable>
              )}
            </View>
            {current.merchantName && (
              <View className="flex-row items-center justify-between gap-3">
                <Text className="font-ui text-text-2 flex-1" style={{ fontSize: rf(13) }}>Always use my pick for {current.merchantName}</Text>
                <Switch style={{ alignSelf: "center" }} value={always} onValueChange={setAlways} trackColor={{ true: colors["brand-fill"], false: colors["surface-2"] }} />
              </View>
            )}
          </Animated.View>
        )}
      </View>

      {failed.length > 0 && (
        <View className="flex-row items-center gap-3 mx-5 mb-3">
          <View className="flex-1">
            <SheetError>{failed.length === 1 ? `Couldn't save ${failed[0]!.item.merchantName ?? failed[0]!.item.name}.` : `Couldn't save ${failed.length} of them.`}</SheetError>
          </View>
          <PillButton label="Try again" variant="subtle" size="sm" inline onPress={retryFailed} />
        </View>
      )}
      {pending && (
        <View className="flex-row items-center justify-between gap-3 mx-5 mb-3 rounded-full bg-surface border-card border-ink pl-4 pr-2" style={{ minHeight: 48 }} accessibilityLiveRegion="polite">
          <Text className="font-ui text-text flex-1" style={{ fontSize: rf(14) }} numberOfLines={1}>
            {pending.item.merchantName ?? pending.item.name}
            {pending.categoryName ? `: ${pending.categoryName}` : " reviewed"}
          </Text>
          <Pressable onPress={undo} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Undo ${pending.item.merchantName ?? pending.item.name}`} className="h-9 px-3 items-center justify-center active:opacity-70">
            <Text className="font-ui-semibold text-brand" style={{ fontSize: rf(14) }}>Undo</Text>
          </Pressable>
        </View>
      )}
      {current && (
        <View className="flex-row justify-between px-6">
          <Text className="font-ui text-text-3" style={{ fontSize: rf(12) }}>Swipe left: other category</Text>
          <Text className="font-ui text-text-3" style={{ fontSize: rf(12) }}>Swipe right: confirm</Text>
        </View>
      )}

      <CategoryPickerSheet
        visible={picking}
        onClose={() => setPicking(false)}
        selectedId={current?.categoryId ?? null}
        includeUncategorized={false}
        onSelect={(categoryId, name) => {
          setPicking(false);
          if (categoryId) resolve(categoryId, name ?? null);
        }}
      />
    </View>
  );
}
