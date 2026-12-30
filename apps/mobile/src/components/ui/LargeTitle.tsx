import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Text, useWindowDimensions, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { Stack } from "expo-router";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { useRF } from "@/theme/responsiveFont";

/** The back button and its margin, kept clear on both sides of the bar. */
const BAR_SIDE = 64;

/**
 * A pushed screen's large title, with the control that switches what the
 * screen shows under it. Both are part of the page and scroll away with it;
 * once they're gone, a compact copy of the control fades into the top bar.
 */
export function useLargeTitle() {
  const [collapsed, setCollapsed] = useState(false);
  const height = useRef(0);
  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    // Two marks, so resting on the edge doesn't flicker between them.
    setCollapsed((was) => (height.current > 0 ? y > height.current - (was ? 24 : 8) : false));
  }, []);
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    height.current = e.nativeEvent.layout.height;
  }, []);
  return { collapsed, scrollProps: { onScroll, scrollEventThrottle: 16 }, onLayout };
}

export function LargeTitle({ title, action, children, onLayout }: { title: string; action?: ReactNode; /** The switch under the title. */ children?: ReactNode; onLayout: (e: LayoutChangeEvent) => void }) {
  const rf = useRF();
  return (
    <View className="gap-3" onLayout={onLayout}>
      <View className="flex-row items-center justify-between gap-3">
        <Text className="font-display text-text flex-1" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: rf(36), lineHeight: rf(42), letterSpacing: -1 }} accessibilityRole="header">
          {title}
        </Text>
        {action}
      </View>
      {children}
    </View>
  );
}

/** The top bar's side of it: nothing at rest, the compact control once the title has scrolled away. */
export function CompactBar({ visible, width, children }: { visible: boolean; width: number; children: ReactNode }) {
  return <Stack.Screen options={{ headerTitle: () => <Fade visible={visible} width={width}>{children}</Fade> }} />;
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
