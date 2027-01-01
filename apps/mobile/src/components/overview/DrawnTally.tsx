import { useEffect, useState } from "react";
import { View } from "react-native";
import Svg, { Line } from "react-native-svg";
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withDelay, withTiming, type SharedValue } from "react-native-reanimated";
import { firstTime } from "@/lib/seenOnce";

const AnimatedLine = Animated.createAnimatedComponent(Line);

// The brand mark on its 24-unit grid (components/BootSplash.tsx), cropped to its ink.
export const STROKES = [
  { x1: 7, y1: 6, x2: 7, y2: 18 },
  { x1: 10, y1: 6, x2: 10, y2: 18 },
  { x1: 13, y1: 6, x2: 13, y2: 18 },
  { x1: 16, y1: 6, x2: 16, y2: 18 },
  { x1: 5, y1: 17.5, x2: 18.5, y2: 5.5 },
] as const;
const MS = 1000;

function Stroke({ i, progress, color }: { i: number; progress: SharedValue<number>; color: string }) {
  const s = STROKES[i]!;
  const length = Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
  // Uprights take a quarter of the first 60% each, overlapping a little; the cross the rest.
  const from = i < 4 ? i * 0.13 : 0.64;
  const to = i < 4 ? from + 0.22 : 1;
  const animatedProps = useAnimatedProps(() => {
    const t = Math.min(1, Math.max(0, (progress.value - from) / (to - from)));
    return { strokeDashoffset: length * (1 - t), strokeOpacity: t > 0.001 ? 1 : 0 };
  });
  return <AnimatedLine {...s} stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeDasharray={[length, length]} animatedProps={animatedProps} />;
}

/**
 * The tally mark on a reached goal. Draws itself the first time this phone
 * shows that goal reached, then stays still; still from the start with
 * Reduce Motion. Decorative: the words beside it say the goal was passed.
 */
export function DrawnTally({ seenKey, color, accent, height = 44 }: { seenKey: string; color: string; accent: string; height?: number }) {
  const still = useReducedMotion();
  const progress = useSharedValue(1);
  const [ready, setReady] = useState(still);
  useEffect(() => {
    if (still) return;
    let live = true;
    void firstTime(`goalReached.${seenKey}`).then((first) => {
      if (!live) return;
      if (first) {
        progress.value = 0;
        progress.value = withDelay(150, withTiming(1, { duration: MS, easing: Easing.inOut(Easing.quad) }));
      }
      setReady(true);
    });
    return () => {
      live = false;
    };
  }, [seenKey, still, progress]);
  const width = (height * 16.4) / 15;
  return (
    <View style={{ width, height, opacity: ready ? 1 : 0 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={width} height={height} viewBox="3.6 4.3 16.4 15">
        {STROKES.map((_, i) => (
          <Stroke key={i} i={i} progress={progress} color={i === 4 ? accent : color} />
        ))}
      </Svg>
    </View>
  );
}
