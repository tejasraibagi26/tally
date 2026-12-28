import { useState } from "react";
import { Platform, Pressable, Text } from "react-native";
import { useColorScheme } from "nativewind";
import { Calendar } from "lucide-react-native";
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { useThemeColors } from "@/theme/useThemeColors";
import { useRF } from "@/theme/responsiveFont";

/** Local Y/M/D, not toISOString() -- see AddTransactionSheet.tsx's note. */
export function toDateString(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** A date inside a FormSheet: Android's own dialog, or iOS's calendar opening under the row. */
export function SheetDateRow({ value, onChange }: { value: Date | null; onChange: (d: Date) => void }) {
  const colors = useThemeColors();
  const rf = useRF();
  const { colorScheme } = useColorScheme();
  const [open, setOpen] = useState(false);
  const label = value ? value.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Choose a date";

  function press() {
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: value ?? new Date(),
        mode: "date",
        display: "default",
        onChange: (event, selected) => {
          if (event.type === "set" && selected) onChange(selected);
        },
      });
    } else {
      if (!value) onChange(new Date());
      setOpen((v) => !v);
    }
  }

  return (
    <>
      <Pressable onPress={press} accessibilityRole="button" accessibilityLabel={`Date: ${label}`} className="flex-row items-center justify-between rounded-control bg-surface-2 px-[14px]" style={{ height: 46 }}>
        <Text className={value ? "font-ui text-text" : "font-ui text-text-3"} style={{ fontSize: rf(15) }}>{label}</Text>
        <Calendar size={16} color={colors["text-3"]} strokeWidth={1.75} />
      </Pressable>
      {Platform.OS === "ios" && open && value && (
        <DateTimePicker
          value={value}
          mode="date"
          display="inline"
          themeVariant={colorScheme === "dark" ? "dark" : "light"}
          accentColor={colors.brand}
          onChange={(_, selected) => {
            if (selected) onChange(selected);
          }}
        />
      )}
    </>
  );
}
