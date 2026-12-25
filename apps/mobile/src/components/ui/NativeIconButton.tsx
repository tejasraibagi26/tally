import { Platform, Pressable, View } from "react-native";
import { useColorScheme } from "nativewind";
import { requireOptionalNativeModule } from "expo-modules-core";
import type { LucideIcon } from "lucide-react-native";
import { useThemeColors } from "@/theme/useThemeColors";

type SwiftUI = typeof import("@expo/ui/swift-ui");
type SwiftUIModifiers = typeof import("@expo/ui/swift-ui/modifiers");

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

/**
 * A round icon button drawn by the system: SwiftUI's glass button on iOS 26,
 * its bordered one before that. Android has a Material tonal button: a round
 * fill with the platform's own ripple. The box is a fixed 44 points, so the
 * native view can't push the title beside it around (see 2.23.2).
 *
 * The system draws the button; the icon on it is Tally's own (lucide, like
 * every other icon in the app), not an SF Symbol.
 */
export function NativeIconButton({
  icon: Icon,
  iconSize = 20,
  label,
  onPress,
}: {
  icon: LucideIcon;
  iconSize?: number;
  /** What a tap does, for screen readers. */
  label: string;
  onPress: () => void;
}) {
  const colors = useThemeColors();
  const { colorScheme } = useColorScheme();

  const glyph = <Icon size={iconSize} color={colors["text-2"]} strokeWidth={1.75} />;

  if (swift) {
    const { Host, Button, Image } = swift.ui;
    const { buttonStyle, buttonBorderShape, controlSize, accessibilityLabel, frame, opacity } = swift.modifiers;
    return (
      <View style={{ width: SIZE, height: SIZE }}>
        <Host style={{ width: SIZE, height: SIZE }} colorScheme={colorScheme === "dark" ? "dark" : "light"} ignoreSafeArea="all">
          <Button onPress={onPress} modifiers={[buttonStyle(HAS_GLASS ? "glass" : "bordered"), buttonBorderShape("circle"), controlSize("regular"), accessibilityLabel(label)]}>
            {/* Unseen: it gives the button its size. */}
            <Image systemName="circle" size={17} modifiers={[frame({ width: 22, height: 22 }), opacity(0)]} />
          </Button>
        </Host>
        <View pointerEvents="none" accessibilityElementsHidden className="absolute inset-0 items-center justify-center">
          {glyph}
        </View>
      </View>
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
      {glyph}
    </Pressable>
  );
}
