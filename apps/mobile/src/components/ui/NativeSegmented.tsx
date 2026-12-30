import { Pressable, Text, View } from "react-native";
import { useColorScheme } from "nativewind";
import { composeUI, swiftUI } from "@/components/ui/nativeControls";
import { useRF } from "@/theme/responsiveFont";
import { useThemeColors } from "@/theme/useThemeColors";

const HEIGHT = { regular: 36, compact: 32 };

/**
 * The system's segmented control: SwiftUI's segmented Picker on iOS (Liquid
 * Glass on iOS 26), Material 3 segmented buttons on Android. It always fills
 * a box whose width the caller sets, so its own idea of its width can't push
 * anything around (why v2.23's was reverted).
 */
export function NativeSegmented<T extends string>({
  options,
  value,
  onChange,
  label,
  compact = false,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
  /** The control's name, for screen readers. */
  label: string;
  compact?: boolean;
}) {
  const colors = useThemeColors();
  const rf = useRF();
  // The app's theme, which can differ from the system's.
  const scheme = useColorScheme().colorScheme === "dark" ? "dark" : "light";
  const height = compact ? HEIGHT.compact : HEIGHT.regular;

  if (swiftUI) {
    const { Host, Picker, Text: SwiftText } = swiftUI.ui;
    const { pickerStyle, tag } = swiftUI.modifiers;
    return (
      <Host style={{ width: "100%", height }} colorScheme={scheme} ignoreSafeArea="all">
        <Picker<string> label={label} selection={value} onSelectionChange={(next) => onChange(next as T)} modifiers={[pickerStyle("segmented")]}>
          {options.map((o) => (
            <SwiftText key={o.value} modifiers={[tag(o.value)]}>{o.label}</SwiftText>
          ))}
        </Picker>
      </Host>
    );
  }

  if (composeUI) {
    const { Host, SingleChoiceSegmentedButtonRow, SegmentedButton, Text: ComposeText } = composeUI.ui;
    const { fillMaxWidth, weight } = composeUI.modifiers;
    const tones = {
      activeContainerColor: colors["brand-subtle"],
      activeContentColor: colors.brand,
      activeBorderColor: colors["border-strong"],
      inactiveContainerColor: colors.surface,
      inactiveContentColor: colors["text-2"],
      inactiveBorderColor: colors["border-strong"],
    };
    return (
      <Host matchContents={{ vertical: true }} colorScheme={scheme} style={{ width: "100%" }}>
        <SingleChoiceSegmentedButtonRow modifiers={[fillMaxWidth()]}>
          {options.map((o) => (
            <SegmentedButton key={o.value} selected={o.value === value} onClick={() => onChange(o.value)} colors={tones} modifiers={[weight(1)]}>
              <SegmentedButton.Label>
                <ComposeText maxLines={1} style={{ fontSize: compact ? 12 : 14 }}>{o.label}</ComposeText>
              </SegmentedButton.Label>
            </SegmentedButton>
          ))}
        </SingleChoiceSegmentedButtonRow>
      </Host>
    );
  }

  return (
    <View className="flex-row rounded-full bg-sunken" style={{ height, padding: 3 }} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            className={`flex-1 rounded-full items-center justify-center ${on ? "bg-surface" : "active:opacity-70"}`}
          >
            <Text className="font-ui-semibold" numberOfLines={1} style={{ fontSize: rf(compact ? 13 : 14), color: on ? colors.text : colors["text-2"] }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
