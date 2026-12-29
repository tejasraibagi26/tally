import { createContext, useContext, type ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useScreenContentTop } from "@/components/ui/ScreenHeader";

/** True inside a tab screen that the new look opens as a pushed screen instead. */
const Pushed = createContext(false);
export const usePushed = () => useContext(Pushed);

/** Shows a tab's screen as a pushed one: under the header, with no tab bar to clear. */
export function PushedTab({ children }: { children: ReactNode }) {
  const top = useScreenContentTop(0);
  return (
    <Pushed.Provider value>
      <View className="flex-1 bg-canvas" style={{ paddingTop: top }}>{children}</View>
    </Pushed.Provider>
  );
}

/** Where a tab screen's content starts: under the clock, or right away when pushed (PushedTab has cleared the header). */
export function useTabContentTop(): number {
  const insets = useSafeAreaInsets();
  return (usePushed() ? 0 : insets.top) + 12;
}
