import { useRef, useState } from "react";
import { PanResponder, Platform, View, type LayoutChangeEvent } from "react-native";
import { useColorScheme } from "nativewind";
import { composeUI, swiftUI } from "@/components/ui/nativeControls";
import { useThemeColors } from "@/theme/useThemeColors";

const HEIGHT = 36; // the touch row
const TRACK = 8;
const THUMB = 22;

interface SliderProps {
  value: number;
  onValueChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  /** Lets a parent ScrollView hold still mid-drag. */
  onSlidingChange?: (sliding: boolean) => void;
  accessibilityLabel?: string;
  /** The value in words, for screen readers. */
  valueText?: string;
}

/** The nearest step from `min`. Float steps (0.0025) drift, so keep 6 places. */
function toStep(v: number, { min, max, step }: Pick<SliderProps, "min" | "max" | "step">) {
  const stepped = step && step > 0 ? min + Math.round((v - min) / step) * step : v;
  return Math.min(max, Math.max(min, Math.round(stepped * 1e6) / 1e6));
}

/**
 * The system's slider in the app's brand colour: SwiftUI's on iOS, Material
 * 3's on Android. Steps are rounded here rather than given to the control,
 * which would draw a tick for each (Monthly saving has 200).
 */
export function AppSlider(props: SliderProps) {
  const { value, onValueChange, min, max, onSlidingChange, accessibilityLabel, valueText } = props;
  const colors = useThemeColors();
  const scheme = useColorScheme().colorScheme === "dark" ? "dark" : "light";
  function change(raw: number) {
    const next = toStep(raw, props);
    if (next !== value) onValueChange(next);
  }

  if (swiftUI) {
    const { Host, Slider } = swiftUI.ui;
    const { tint, accessibilityLabel: name, accessibilityValue } = swiftUI.modifiers;
    return (
      <Host style={{ width: "100%", height: HEIGHT }} colorScheme={scheme} ignoreSafeArea="all">
        <Slider
          value={value}
          min={min}
          max={max}
          onValueChange={change}
          onEditingChanged={onSlidingChange}
          modifiers={[tint(colors["brand-fill"]!), ...(accessibilityLabel ? [name(accessibilityLabel)] : []), ...(valueText ? [accessibilityValue(valueText)] : [])]}
        />
      </Host>
    );
  }
  if (composeUI) {
    const { Host, Slider } = composeUI.ui;
    return (
      <Host matchContents={{ vertical: true }} style={{ width: "100%" }} colorScheme={scheme}>
        <Slider
          value={value}
          min={min}
          max={max}
          onValueChange={(v) => {
            onSlidingChange?.(true);
            change(v);
          }}
          onValueChangeFinished={() => onSlidingChange?.(false)}
          colors={{ thumbColor: colors["brand-fill"], activeTrackColor: colors["brand-fill"], inactiveTrackColor: colors["brand-subtle"] }}
        />
      </Host>
    );
  }
  return <DrawnSlider {...props} />;
}

/** For builds without the native controls: a sunken track, filled in brand, with a brand thumb. */
function DrawnSlider({
  value,
  onValueChange,
  min,
  max,
  step,
  onSlidingChange,
  accessibilityLabel,
}: SliderProps) {
  const colors = useThemeColors();
  const [width, setWidth] = useState(0);
  const [sliding, setSliding] = useState(false);
  // The responder is made once; it reads the latest props through this ref.
  const live = useRef({ value, onValueChange, min, max, step, width, onSlidingChange, startX: 0 });
  live.current = { ...live.current, value, onValueChange, min, max, step, width, onSlidingChange };

  const span = max - min || 1;
  const frac = Math.min(1, Math.max(0, (value - min) / span));
  const usable = Math.max(0, width - THUMB);
  const thumbX = frac * usable;

  const snap = (v: number) => toStep(v, live.current);
  function setFromX(x: number) {
    const { width: w, min: lo, max: hi, value: current, onValueChange: emit } = live.current;
    const room = Math.max(1, w - THUMB);
    const next = snap(lo + (Math.min(room, Math.max(0, x - THUMB / 2)) / room) * (hi - lo));
    if (next !== current) emit(next);
  }
  function end() {
    setSliding(false);
    live.current.onSlidingChange?.(false);
  }

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: (e) => {
        live.current.startX = e.nativeEvent.locationX;
        setSliding(true);
        live.current.onSlidingChange?.(true);
        setFromX(live.current.startX);
      },
      onPanResponderMove: (_e, g) => setFromX(live.current.startX + g.dx),
      onPanResponderRelease: end,
      onPanResponderTerminate: end,
    }),
  ).current;

  const stepBy = step && step > 0 ? step : span / 100;
  const shadow =
    Platform.OS === "ios"
      ? { shadowColor: "#1D1B2F", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.18, shadowRadius: 4 }
      : { boxShadow: "0px 1px 4px 0px rgba(29, 27, 47, 0.22)" };

  return (
    <View
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
      style={{ height: HEIGHT, justifyContent: "center" }}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min, max, now: value }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) => {
        const next = snap(value + (e.nativeEvent.actionName === "increment" ? stepBy : -stepBy));
        if (next !== value) onValueChange(next);
      }}
      {...responder.panHandlers}
    >
      <View
        pointerEvents="none"
        style={{ height: TRACK, borderRadius: TRACK, backgroundColor: colors.sunken, overflow: "hidden" }}
      >
        <View style={{ height: "100%", width: thumbX + THUMB / 2, backgroundColor: colors["brand-fill"] }} />
      </View>
      <View
        pointerEvents="none"
        style={[
          {
            position: "absolute",
            left: thumbX,
            width: THUMB,
            height: THUMB,
            borderRadius: THUMB / 2,
            borderWidth: 3,
            borderColor: colors.surface,
            backgroundColor: colors["brand-fill"],
            transform: [{ scale: sliding ? 1.12 : 1 }],
          },
          shadow,
        ]}
      />
    </View>
  );
}
