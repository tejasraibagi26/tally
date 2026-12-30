import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ScrollView, Text, useWindowDimensions, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewProps } from "react-native";
import { Stack } from "expo-router";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { useRF } from "@/theme/responsiveFont";

/** The back button and its margin, kept clear on both sides of the bar. */
const BAR_SIDE = 64;

/** The one screen title, on tabs and pushed screens alike. */
export function ScreenTitle({ children }: { children: string }) {
  const rf = useRF();
  return (
    <Text className="font-display text-text flex-1" numberOfLines={2} maxFontSizeMultiplier={1.25} style={{ fontSize: rf(30), lineHeight: rf(36), letterSpacing: -0.8 }} accessibilityRole="header">
      {children}
    </Text>
  );
}

/**
 * A pushed screen's title, with the control that switches what the screen
 * shows under it. Both are part of the page and scroll away with it; once
 * they're gone, the title (or a compact copy of the control) fades into the
 * top bar.
 */
export function useLargeTitle() {
  const [collapsed, setCollapsed] = useState(false);
  // A line of title, until the real thing is measured.
  const height = useRef(40);
  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    // Two marks, so resting on the edge doesn't flicker between them.
    setCollapsed((was) => y > height.current - (was ? 24 : 8));
  }, []);
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    height.current = e.nativeEvent.layout.height;
  }, []);
  return { collapsed, scrollProps: { onScroll, scrollEventThrottle: 16 }, onLayout };
}

export function LargeTitle({ title, action, children, onLayout }: { title: string; action?: ReactNode; /** The switch under the title. */ children?: ReactNode; onLayout?: (e: LayoutChangeEvent) => void }) {
  return (
    <View className="gap-3" onLayout={onLayout}>
      <View className="flex-row items-center justify-between gap-3">
        <ScreenTitle>{title}</ScreenTitle>
        {action}
      </View>
      {children}
    </View>
  );
}

/** A pushed screen's ScrollView, opening on its title. */
export function TitledScroll({ title, action, children, ...scroll }: ScrollViewProps & { title: string; action?: ReactNode }) {
  const { collapsed, scrollProps, onLayout } = useLargeTitle();
  return (
    <>
      <CompactTitle title={title} visible={collapsed} />
      <ScrollView {...scroll} {...scrollProps}>
        <LargeTitle title={title} action={action} onLayout={onLayout} />
        {children}
      </ScrollView>
    </>
  );
}

/** The top bar's side of it: nothing at rest, the compact control once the title has scrolled away. */
export function CompactBar({ visible, width, children }: { visible: boolean; width: number; children: ReactNode }) {
  return <Stack.Screen options={{ headerTitle: () => <Fade visible={visible} width={width}>{children}</Fade> }} />;
}

/** The same with just the title, for a screen without a switch. */
export function CompactTitle({ title, visible }: { title: string; visible: boolean }) {
  const rf = useRF();
  return (
    <CompactBar visible={visible} width={220}>
      <Text className="font-ui-semibold text-text text-center" numberOfLines={1} maxFontSizeMultiplier={1.25} style={{ fontSize: rf(16) }}>{title}</Text>
    </CompactBar>
  );
}

function Fade({ visible, width, children }: { visible: boolean; width: number; children: ReactNode }) {
  const { width: screen } = useWindowDimensions();
  const still = useReducedMotion();
  const shown = useSharedValue(visible ? 1 : 0);
  useEffect(() => {
    shown.value = withTiming(visible ? 1 : 0, { duration: still ? 0 : 180 });
  }, [visible, still, shown]);
  const style = useAnimatedStyle(() => ({ opacity: shown.value, transform: [{ translateY: (1 - shown.value) * 6 }] }));
  return (
    <Animated.View
      pointerEvents={visible ? "auto" : "none"}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? "auto" : "no-hide-descendants"}
      style={[{ width: Math.min(width, screen - BAR_SIDE * 2) }, style]}
    >
      {children}
    </Animated.View>
  );
}
