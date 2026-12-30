import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Platform, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { usePushedScroll } from "@/lib/tabScreen";

/**
 * Android's floating tab bar (components/AndroidTabBar.tsx) tucks into a
 * compact, icon-only pill while a tab screen scrolls down and expands again
 * on any scroll up, at the top, or a moment after scrolling stops (mobile
 * v2.26.0, spec: Android fluid nav, option A). Plain JS listeners, not a
 * module-level shared value: the bar owns its own useSharedValue and
 * animates it, so nothing Reanimated runs at import time. Only the focused
 * tab scrolls at a time, and the bar resets this on every tab change.
 */
const COMPACT_AFTER_Y = 40; // px scrolled before the bar may tuck in
const DIRECTION_SLOP = 6; // px between events that count as a direction
const RESET_AFTER_MS = 1200; // expand again this long after the last scroll event

let compactNow = false;
const listeners = new Set<(compact: boolean) => void>();

export function setTabBarCompact(compact: boolean) {
  if (compact === compactNow) return;
  compactNow = compact;
  listeners.forEach((l) => l(compact));
}

export function subscribeTabBarCompact(listener: (compact: boolean) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

type ScrollProps = { onScroll?: (e: NativeSyntheticEvent<NativeScrollEvent>) => void; scrollEventThrottle?: number };

/**
 * Spread onto a tab screen's ScrollView / FlatList. Opened as a pushed screen
 * (PushedTab), it reports to that screen's title instead. A no-op on iOS (system
 * tab bar), with TalkBack on, or at font scale 1.3+, where a bar that
 * changes size under you costs more than the room it gives back.
 */
export function useTabBarScroll(): ScrollProps {
  const pushed = usePushedScroll();
  const { fontScale } = useWindowDimensions();
  const [screenReader, setScreenReader] = useState(false);
  const lastY = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (Platform.OS !== "android") return;
    AccessibilityInfo.isScreenReaderEnabled().then(setScreenReader);
    const sub = AccessibilityInfo.addEventListener("screenReaderChanged", setScreenReader);
    return () => {
      sub.remove();
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  if (pushed) return pushed;
  if (Platform.OS !== "android" || screenReader || fontScale >= 1.3) return {};

  return {
    scrollEventThrottle: 16,
    onScroll: (e) => {
      const y = e.nativeEvent.contentOffset.y;
      // lastY is the anchor of the last decided direction, so a slow drag
      // still adds up past the slop instead of resetting every event.
      if (y < 8) setTabBarCompact(false);
      if (y > lastY.current + DIRECTION_SLOP) {
        if (y > COMPACT_AFTER_Y) setTabBarCompact(true);
        lastY.current = y;
      } else if (y < lastY.current - DIRECTION_SLOP) {
        setTabBarCompact(false);
        lastY.current = y;
      }
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setTabBarCompact(false), RESET_AFTER_MS);
    },
  };
}
