import { useEffect, useState } from "react";
import { AppState, Platform, Pressable, Text, View } from "react-native";
import { usePathname, useSegments } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { CloudOff } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ago } from "@tally/core/connectionState";
import { ANDROID_TAB_BAR_GAP, ANDROID_TAB_BAR_HEIGHT } from "@/components/AndroidTabBar";
import { checkConnection } from "@/lib/api";
import { useConnectivity } from "@/lib/connectivity";
import { useThemeColors } from "@/theme/useThemeColors";
import { useRF } from "@/theme/responsiveFont";

const CHECK_EVERY_MS = 15_000;
const UNSAVED_MS = 5000;
// The system tab bar's height above the home indicator: this sits at the
// root, outside the tab controller whose safe area would include it.
const IOS_TAB_BAR = 56;
// Screens with their own bottom edge or their own "couldn't save" state.
const HIDDEN_ON = new Set(["lock", "login", "more", "[id]", "review"]);

/**
 * "Offline · saved 2h ago", floating at the bottom of every screen while the
 * server can't be reached. The age is the oldest data on screen, so it never
 * reads fresher than what's shown. Tap to check again; it also checks on its
 * own, and lib/queryClient.ts refreshes everything once it gets through.
 */
export function OfflinePill() {
  const { offline, unsavedCount } = useConnectivity();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const rf = useRF();
  const segments = useSegments() as string[];
  const pathname = usePathname();
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [unsaved, setUnsaved] = useState(false);

  useEffect(() => {
    if (!offline) return;
    const timer = setInterval(() => {
      if (AppState.currentState === "active") void checkConnection();
    }, CHECK_EVERY_MS);
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "active") void checkConnection();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [offline]);

  useEffect(() => {
    if (!offline) return;
    const read = () => {
      const times = queryClient
        .getQueryCache()
        .findAll({ type: "active" })
        .map((q) => q.state.dataUpdatedAt)
        .filter((t) => t > 0);
      setSavedAt(times.length > 0 ? Math.min(...times) : null);
    };
    // After the screen just opened has subscribed to its data.
    const first = setTimeout(read, 100);
    const timer = setInterval(read, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [offline, pathname, queryClient]);

  useEffect(() => {
    if (unsavedCount === 0) return;
    setUnsaved(true);
    const t = setTimeout(() => setUnsaved(false), UNSAVED_MS);
    return () => clearTimeout(t);
  }, [unsavedCount]);

  const inTabs = segments[0] === "(tabs)";
  // card/[id] is a normal pushed screen; only the transaction sheet hides it.
  const last = segments[segments.length - 1] ?? "";
  const hiddenHere = HIDDEN_ON.has(inTabs ? last : (segments[0] ?? ""));
  if (!offline || hiddenHere) return null;

  const tabBar = Platform.OS === "ios" ? IOS_TAB_BAR : ANDROID_TAB_BAR_GAP + ANDROID_TAB_BAR_HEIGHT;
  const bottom = insets.bottom + (inTabs ? tabBar : 0) + 12;
  const label = unsaved ? "Not saved. Changes need a connection" : savedAt ? `Offline · saved ${ago(new Date(savedAt).toISOString())}` : "Offline";

  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: 16, right: 16, bottom, alignItems: "center" }}>
      <Pressable
        onPress={() => void checkConnection()}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint="Checks the connection again"
        accessibilityLiveRegion="polite"
        className="flex-row items-center gap-2 rounded-full px-4 active:opacity-80"
        style={{ height: OFFLINE_PILL_HEIGHT, backgroundColor: colors.raised, borderWidth: 1, borderColor: colors.border }}
      >
        <CloudOff size={14} color={unsaved ? colors.negative : colors["text-2"]} strokeWidth={2} />
        <Text className="font-ui-medium" numberOfLines={1} style={{ fontSize: rf(13), color: colors.text }}>{label}</Text>
      </Pressable>
    </View>
  );
}

const OFFLINE_PILL_HEIGHT = 36;
/** What a Toast adds to its own bottom offset so the two don't overlap. */
export const OFFLINE_PILL_CLEARANCE = OFFLINE_PILL_HEIGHT + 8;
