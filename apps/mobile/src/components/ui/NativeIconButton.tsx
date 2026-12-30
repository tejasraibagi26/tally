import { Platform, Pressable, View } from "react-native";
import { useColorScheme } from "nativewind";
import type { LucideIcon } from "lucide-react-native";
import { swiftUI as swift } from "@/components/ui/nativeControls";
import { useThemeColors } from "@/theme/useThemeColors";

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
