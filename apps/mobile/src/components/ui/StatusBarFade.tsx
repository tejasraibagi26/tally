import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { usePushed } from "@/lib/tabScreen";
import { useThemeColors } from "@/theme/useThemeColors";

const TAIL = 14;

/**
 * Fades scrolled content out under the clock and battery on the four tabs,
 * which have no header of their own; the same treatment as the scrim under
 * AndroidTabBar. Render it after the ScrollView. Absolute: no layout.
 */
export function StatusBarFade() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const height = insets.top + TAIL;
  const pushed = usePushed();
  if (insets.top === 0 || pushed) return null;
  return (
    <View pointerEvents="none" style={{ position: "absolute", top: 0, left: 0, right: 0, height }}>
      <Svg width="100%" height={height}>
        <Defs>
          <LinearGradient id="statusBarFade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.canvas} stopOpacity={1} />
            <Stop offset={(insets.top - 8) / height} stopColor={colors.canvas} stopOpacity={1} />
            <Stop offset="1" stopColor={colors.canvas} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width="100%" height={height} fill="url(#statusBarFade)" />
      </Svg>
    </View>
  );
}
