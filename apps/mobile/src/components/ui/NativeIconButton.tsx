import { Platform, Pressable, type ColorValue } from "react-native";
import { useColorScheme } from "nativewind";
import { requireOptionalNativeModule } from "expo-modules-core";
import type { LucideIcon } from "lucide-react-native";
import { useThemeColors } from "@/theme/useThemeColors";

type SwiftUI = typeof import("@expo/ui/swift-ui");
type SwiftUIModifiers = typeof import("@expo/ui/swift-ui/modifiers");
type SymbolName = NonNullable<Parameters<SwiftUI["Image"]>[0]["systemName"]>;

// SwiftUI through @expo/ui, iOS only. Loaded only when this build has the
// native side, since an over-the-air update can reach an older build (the
// same check as nativeBlur.ts). Null means: draw the round button ourselves.
const swift: { ui: SwiftUI; modifiers: SwiftUIModifiers } | null = (() => {
  if (Platform.OS !== "ios" || !requireOptionalNativeModule("ExpoUI")) return null;
  try {
    return {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      ui: require("@expo/ui/swift-ui") as SwiftUI,
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      modifiers: require("@expo/ui/swift-ui/modifiers") as SwiftUIModifiers,
    };
  } catch {
    return null;
  }
})();

/** Liquid Glass buttons arrived in iOS 26; earlier versions get the system's bordered one. */
const HAS_GLASS = Platform.OS === "ios" && parseInt(String(Platform.Version), 10) >= 26;

/** The smallest comfortable touch target, and the size iOS gives its own bar buttons. */
const SIZE = 44;
const ICON = 17;

/**
 * A round icon button drawn by the system: SwiftUI's glass button on iOS 26,
 * its bordered one before that. Android has a Material tonal button: a round
 * fill with the platform's own ripple. The box is a fixed 44 points, so the
 * native view can't push the title beside it around (see 2.23.2).
 */
export function NativeIconButton({
  symbol,
  icon: Icon,
  label,
  onPress,
}: {
  /** SF Symbol, iOS. */
  symbol: SymbolName;
  /** The same icon where SF Symbols don't exist. */
  icon: LucideIcon;
  /** What a tap does, for screen readers. */
  label: string;
  onPress: () => void;
}) {
  const colors = useThemeColors();
  const { colorScheme } = useColorScheme();

  if (swift) {
    const { Host, Button, Image } = swift.ui;
    const { buttonStyle, buttonBorderShape, controlSize, accessibilityLabel, frame } = swift.modifiers;
    return (
      <Host style={{ width: SIZE, height: SIZE }} colorScheme={colorScheme === "dark" ? "dark" : "light"} ignoreSafeArea="all">
        <Button onPress={onPress} modifiers={[buttonStyle(HAS_GLASS ? "glass" : "bordered"), buttonBorderShape("circle"), controlSize("regular"), accessibilityLabel(label)]}>
          <Image systemName={symbol} size={ICON} color={colors.text as ColorValue} modifiers={[frame({ width: 22, height: 22 })]} />
        </Button>
      </Host>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      android_ripple={{ color: colors["border-strong"], borderless: true, radius: SIZE / 2 }}
      className="items-center justify-center rounded-full bg-surface"
      style={{ width: SIZE, height: SIZE }}
    >
      <Icon size={20} color={colors.text} strokeWidth={1.9} />
    </Pressable>
  );
}
