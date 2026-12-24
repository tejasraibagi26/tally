import { Pressable, Text } from "react-native";
import { Card } from "@/components/ui/Card";
import { useConnectivity } from "@/lib/connectivity";
import { useThemeColors } from "@/theme/useThemeColors";
import { useRF } from "@/theme/responsiveFont";

/**
 * The request failed and there's no saved copy to show. Every screen checks
 * for this (`isError && !data`) before its empty state, so a screen that
 * never loaded doesn't claim "No loans yet".
 */
export function NotLoaded({ onRetry }: { onRetry: () => unknown }) {
  const { offline } = useConnectivity();
  const colors = useThemeColors();
  const rf = useRF();
  return (
    <Card className="px-5 py-6 gap-3 items-start">
      <Text className="font-ui-semibold text-text" style={{ fontSize: rf(16) }}>{offline ? "Not saved on this phone yet" : "Couldn't load this"}</Text>
      <Text className="font-ui text-text-2" style={{ fontSize: rf(13.5), lineHeight: rf(19) }}>
        {offline ? "You're offline. Once this has loaded with a connection, it's here offline too." : "Check your connection and try again."}
      </Text>
      <Pressable onPress={() => void onRetry()} accessibilityRole="button" className="h-10 rounded-full items-center justify-center px-5 bg-brand-subtle active:opacity-80 mt-1">
        <Text className="font-ui-semibold" style={{ fontSize: rf(13.5), color: colors.brand }}>Try again</Text>
      </Pressable>
    </Card>
  );
}
