import { useEffect, useRef, useState, type ComponentProps } from "react";
import { Keyboard, Pressable, Text, Vibration, View, useWindowDimensions, type LayoutChangeEvent } from "react-native";
import type { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { Easing, interpolateColor, runOnJS, useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue } from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { useColorScheme } from "nativewind";
import { useThemeColors } from "@/theme/useThemeColors";
import { POP_FONTS } from "@/theme/pop";
import { withAlpha } from "@/theme/colors";
import { setTabBarCompact, subscribeTabBarCompact } from "@/lib/tabBarScroll";

// Geometry shared with useTabBarBottomClearance (lib/), which pads tab
// screens so their last row clears this floating bar. The expanded size is
// the largest the bar gets, so the clearance never changes with scroll.
export const ANDROID_TAB_BAR_HEIGHT = 64;
export const ANDROID_TAB_BAR_GAP = 10; // above the gesture/nav-bar inset
const COMPACT_HEIGHT = 56;
const SIDE_MARGIN = 16;
const COMPACT_SIDE_MARGIN = 56;
// Tabs sit a fixed 4 px apart and the active pill takes all the width left
// over, so the bar stays full width without wide gaps between icons (v2.26.3).
const ITEM_GAP = 4;
const INNER_PAD = 6;
const SPRING = { damping: 22, stiffness: 260, mass: 0.8 };
const COMPACT_TIMING = { duration: 260, easing: Easing.bezier(0.2, 0.9, 0.3, 1) };

// Item geometry (spec: Android fluid nav, option A).
const ICON = 22;
const ITEM_H = 52;
const ITEM_H_COMPACT = 44;
const IDLE_W = 52; // an inactive tab, expanded
const IDLE_W_COMPACT = 48;
const LABEL_GAP = 8;
const LABEL_SIZE = 14;
const HAPTIC_MS = 10;
// Horizontal travel before a drag on the bar becomes a swipe between tabs
// rather than a tap (v2.28.0), and the vertical travel that rules it out.
const SWIPE_SLOP = 8;
const SWIPE_FAIL_Y = 16;

// expo-router bundles react-navigation without exporting its types, so the
// props come from Tabs' own tabBar prop.
type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

// Child routes that are full-screen on their own and need the bottom edge
// (transaction detail's Save bar); the floating bar hides while one is open.
const HIDE_ON_NESTED = new Set(["[id]"]);

function TabItem({
  index,
  selected,
  label,
  labelWidth,
  activeW,
  activeWCompact,
  focused,
  compact,
  pillColor,
  pillClear,
  icon,
  onPress,
  onLongPress,
  accessibilityLabel,
}: {
  index: number;
  // The highlighted tab's index, on the UI thread. It follows the finger
  // during a swipe, ahead of navigation, and the focused tab otherwise.
  selected: SharedValue<number>;
  label: string;
  labelWidth: number;
  // The active pill's width, expanded and compact: whatever the bar has
  // left after the idle tabs and gaps.
  activeW: number;
  activeWCompact: number;
  focused: boolean;
  compact: SharedValue<number>;
  pillColor: string;
  // pillColor at zero alpha, built from the hex token: withAlpha only parses
  // hex, and dark's pill is already rgba (v2.26.0 crashed on open in dark).
  pillClear: string;
  icon: (color: string) => React.ReactNode;
  onPress: () => void;
  onLongPress: () => void;
  accessibilityLabel?: string;
}) {
  const colors = useThemeColors();
  const active = useSharedValue(focused ? 1 : 0);
  const labelOn = useSharedValue(focused ? 1 : 0);
  const pop = useSharedValue(1);
  const [pressed, setPressed] = useState(false);

  // Driven from the UI thread, so a swipe moves the pill frame by frame
  // without waiting on React or on the tab screen to render (v2.28.1).
  useAnimatedReaction(
    () => selected.value === index,
    (on, prev) => {
      if (prev === null || on === prev) return;
      active.value = withSpring(on ? 1 : 0, SPRING);
      // The label waits for the pill to open, and leaves before it closes.
      labelOn.value = on ? withDelay(120, withTiming(1, { duration: 160 })) : withTiming(0, { duration: 80 });
      if (on) pop.value = withSequence(withTiming(0.86, { duration: 90 }), withSpring(1, SPRING));
    },
  );

  // Icon + label, centred together in the wide pill.
  const contentW = labelWidth > 0 ? ICON + LABEL_GAP + labelWidth : ICON;

  const itemStyle = useAnimatedStyle(() => {
    const c = compact.value;
    const a = active.value;
    const expandedW = IDLE_W + (activeW - IDLE_W) * a;
    const compactW = IDLE_W_COMPACT + (activeWCompact - IDLE_W_COMPACT) * a;
    const w = expandedW + (compactW - expandedW) * c;
    const centered = (w - ICON) / 2;
    // Icon and label centred as a pair while labelled, the icon alone otherwise.
    const labelled = (w - contentW) / 2;
    const padLeft = (centered + (labelled - centered) * a) * (1 - c) + centered * c;
    return {
      width: w,
      height: ITEM_H + (ITEM_H_COMPACT - ITEM_H) * c,
      paddingLeft: Math.max(0, padLeft),
      backgroundColor: interpolateColor(a, [0, 1], [pillClear, pillColor]),
    };
  });
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  // Brand and muted icons cross-fade with the pill, so the colour moves with
  // a swipe too, not only once navigation catches up.
  const iconOnStyle = useAnimatedStyle(() => ({ opacity: active.value }));
  const iconOffStyle = useAnimatedStyle(() => ({ opacity: 1 - active.value }));
  const muted = colors["text-2"];
  const brand = colors.brand;
  const labelStyle = useAnimatedStyle(() => ({
    opacity: labelOn.value * (1 - compact.value),
    color: interpolateColor(active.value, [0, 1], [muted, brand]),
  }));

  // Plain style objects only on the Pressable: NativeWind's interop wrapper
  // drops a function `style` (v1.15.1). The pressed fade is tracked in state.
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      android_ripple={null}
      hitSlop={{ top: 6, bottom: 6 }}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={accessibilityLabel ?? label}
      style={{ opacity: pressed && !focused ? 0.6 : 1 }}
    >
      <Animated.View style={[{ borderRadius: ITEM_H / 2, overflow: "hidden", flexDirection: "row", alignItems: "center" }, itemStyle]}>
        <Animated.View style={[{ width: ICON, height: ICON }, iconStyle]}>
          <Animated.View style={[{ position: "absolute" }, iconOffStyle]}>{icon(muted)}</Animated.View>
          <Animated.View style={[{ position: "absolute" }, iconOnStyle]}>{icon(brand)}</Animated.View>
        </Animated.View>
        <Animated.Text
          numberOfLines={1}
          importantForAccessibility="no"
          style={[{ marginLeft: LABEL_GAP, width: labelWidth || undefined, flexShrink: 0, fontFamily: POP_FONTS["ui-semibold"], fontSize: LABEL_SIZE }, labelStyle]}
        >
          {label}
        </Animated.Text>
      </Animated.View>
    </Pressable>
  );
}

/**
 * Android's tab bar (iOS keeps the system UITabBarController, see
 * app/(tabs)/_layout.tsx): a floating rounded bar where the active tab is a
 * labelled pill and the rest are icons (mobile v2.26.0). It tucks into a
 * narrower, icon-only pill while a tab screen scrolls down (lib/tabBarScroll)
 * and expands again on scroll up or shortly after scrolling stops.
 * Absolutely positioned, so it reserves no layout space -- tab screens pad
 * themselves with useTabBarBottomClearance. Hides with the keyboard up and on
 * nested full-screen routes. More stays in Overview's header, as on iOS.
 * Dragging sideways along the bar slides focus from tab to tab (v2.28.0).
 */
export function AndroidTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const colors = useThemeColors();
  const { colorScheme } = useColorScheme();
  // Android draws no shadow worth the name on a dark canvas, so dark leans on
  // a firmer outline and a brand-tinted pill instead.
  const dark = colorScheme === "dark";
  const insets = useSafeAreaInsets();
  const [keyboardUp, setKeyboardUp] = useState(false);
  const [labelWidths, setLabelWidths] = useState<Record<string, number>>({});
  const pillColor = dark ? withAlpha(colors.brand, 0.22) : colors["brand-subtle"];
  const pillClear = withAlpha(dark ? colors.brand : colors["brand-subtle"], 0);
  const compact = useSharedValue(0);
  const { width: windowWidth } = useWindowDimensions();
  const idleCount = state.routes.length - 1;
  const gaps = ITEM_GAP * idleCount;
  const activeW = windowWidth - 2 * (SIDE_MARGIN + INNER_PAD) - idleCount * IDLE_W - gaps;
  const activeWCompact = windowWidth - 2 * (COMPACT_SIDE_MARGIN + INNER_PAD) - idleCount * IDLE_W_COMPACT - gaps;

  // Swipe along the bar to move between tabs (v2.28.0). The gesture runs on
  // the UI thread and only moves the highlight (`selected`) as the finger
  // passes each tab; navigation happens once, on release, so no tab screen
  // renders mid-swipe (v2.28.1 -- navigating per tab made it lag).
  // Hit-testing uses the settled layout for the highlighted tab, which is
  // stable: when the highlight moves to the tab under the finger, that tab
  // only grows away from the finger, so it never flickers between neighbours.
  const selected = useSharedValue(state.index);
  useEffect(() => {
    selected.value = state.index;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.index]);
  const live = useRef({ state, navigation });
  live.current = { state, navigation };
  const tick = () => Vibration.vibrate(HAPTIC_MS);
  const commit = (i: number) => {
    const { state: s, navigation: nav } = live.current;
    if (i === s.index) return;
    const route = s.routes[i]!;
    const event = nav.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
    if (event.defaultPrevented) selected.value = s.index;
    else nav.navigate(route.name, route.params);
  };
  const tabCount = state.routes.length;
  const swipe = Gesture.Pan()
    .activeOffsetX([-SWIPE_SLOP, SWIPE_SLOP])
    .failOffsetY([-SWIPE_FAIL_Y, SWIPE_FAIL_Y])
    .onStart(() => {
      runOnJS(setTabBarCompact)(false);
    })
    .onUpdate((e) => {
      const c = compact.value;
      const margin = SIDE_MARGIN + (COMPACT_SIDE_MARGIN - SIDE_MARGIN) * c;
      const idleW = IDLE_W + (IDLE_W_COMPACT - IDLE_W) * c;
      const focusW = activeW + (activeWCompact - activeW) * c;
      const x = e.absoluteX - margin - INNER_PAD;
      let i = tabCount - 1;
      let edge = 0;
      for (let t = 0; t < tabCount - 1; t++) {
        edge += (t === selected.value ? focusW : idleW) + ITEM_GAP;
        if (x < edge - ITEM_GAP / 2) {
          i = t;
          break;
        }
      }
      if (i !== selected.value) {
        selected.value = i;
        runOnJS(tick)();
      }
    })
    .onEnd(() => {
      runOnJS(commit)(selected.value);
    });

  useEffect(
    () =>
      subscribeTabBarCompact((c) => {
        compact.value = withTiming(c ? 1 : 0, COMPACT_TIMING);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboardUp(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardUp(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  // Every tab opens with the bar expanded.
  useEffect(() => {
    setTabBarCompact(false);
  }, [state.index]);

  const barStyle = useAnimatedStyle(() => {
    const c = compact.value;
    const margin = SIDE_MARGIN + (COMPACT_SIDE_MARGIN - SIDE_MARGIN) * c;
    return { left: margin, right: margin, height: ANDROID_TAB_BAR_HEIGHT + (COMPACT_HEIGHT - ANDROID_TAB_BAR_HEIGHT) * c };
  });

  const focusedRoute = state.routes[state.index]!;
  // The focused tab's own nested stack (e.g. Transactions' index -> [id]).
  const nested = focusedRoute.state;
  const nestedName = nested?.routes[nested.index ?? 0]?.name;
  if (keyboardUp || (nestedName && HIDE_ON_NESTED.has(nestedName))) return null;

  // Fades content out under the bar and the gesture handle, so text never
  // scrolls through the gap between them. Absolute like the bar: no layout.
  const scrimHeight = insets.bottom + ANDROID_TAB_BAR_GAP + ANDROID_TAB_BAR_HEIGHT;
  const labelOf = (key: string) => {
    const t = descriptors[key]!.options.title;
    return typeof t === "string" ? t : key;
  };

  return (
    <>
      <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: scrimHeight }}>
        <Svg width="100%" height={scrimHeight}>
          <Defs>
            <LinearGradient id="tabBarScrim" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.canvas} stopOpacity={0} />
              <Stop offset="0.55" stopColor={colors.canvas} stopOpacity={0.85} />
              <Stop offset="1" stopColor={colors.canvas} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width="100%" height={scrimHeight} fill="url(#tabBarScrim)" />
        </Svg>
      </View>
      <GestureDetector gesture={swipe}>
      <Animated.View
        accessibilityRole="tablist"
        style={[
          {
            position: "absolute",
            bottom: insets.bottom + ANDROID_TAB_BAR_GAP,
            borderRadius: ANDROID_TAB_BAR_HEIGHT / 2,
            backgroundColor: colors.raised,
            borderWidth: dark ? 1 : 0,
            borderColor: withAlpha(colors["border-strong"], 0.55),
            flexDirection: "row",
            alignItems: "center",
            gap: ITEM_GAP,
            paddingHorizontal: INNER_PAD,
            elevation: 12,
            shadowColor: "#000000",
            shadowOpacity: 0.18,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 6 },
          },
          barStyle,
        ]}
      >
        {/* Off-layout copies of each label, measured once so an active pill
            opens to exactly its label's width (and follows font scale). */}
        <View pointerEvents="none" importantForAccessibility="no-hide-descendants" style={{ position: "absolute", left: 0, top: 0, width: 1000, alignItems: "flex-start", opacity: 0 }}>
          {state.routes.map((route) => (
            <Text
              key={route.key}
              numberOfLines={1}
              style={{ fontFamily: POP_FONTS["ui-semibold"], fontSize: LABEL_SIZE }}
              onLayout={(e: LayoutChangeEvent) => {
                const w = Math.ceil(e.nativeEvent.layout.width);
                setLabelWidths((prev) => (prev[route.key] === w ? prev : { ...prev, [route.key]: w }));
              }}
            >
              {labelOf(route.key)}
            </Text>
          ))}
        </View>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key]!;
          const focused = state.index === index;
          return (
            <TabItem
              key={route.key}
              index={index}
              selected={selected}
              label={labelOf(route.key)}
              labelWidth={labelWidths[route.key] ?? 0}
              activeW={activeW}
              activeWCompact={activeWCompact}
              focused={focused}
              compact={compact}
              pillColor={pillColor}
              pillClear={pillClear}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              icon={(color) => options.tabBarIcon?.({ focused, color, size: ICON })}
              onPress={() => {
                setTabBarCompact(false);
                const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) {
                  selected.value = index;
                  Vibration.vibrate(HAPTIC_MS);
                  navigation.navigate(route.name, route.params);
                }
              }}
              onLongPress={() => navigation.emit({ type: "tabLongPress", target: route.key })}
            />
          );
        })}
      </Animated.View>
      </GestureDetector>
    </>
  );
}
