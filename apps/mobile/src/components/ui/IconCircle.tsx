import type { ReactNode } from "react";
import { View } from "react-native";
import { useThemeColors } from "@/theme/useThemeColors";

/** The neutral circle behind a row's leading icon. Every leading icon sits in a circle: this one, or its own colour's (calm/tone Mark, CategoryAvatar). */
export function IconCircle({ children, tone, size = 28 }: { children: ReactNode; tone?: "negative"; size?: number }) {
  const colors = useThemeColors();
  return (
    <View className="items-center justify-center" style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: tone ? colors["negative-subtle"] : colors.sunken }}>
      {children}
    </View>
  );
}
