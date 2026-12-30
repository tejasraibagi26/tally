import { createContext, useContext, type ReactNode } from "react";
import { View, type ScrollViewProps } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CompactTitle, useLargeTitle } from "@/components/ui/LargeTitle";
import { useScreenContentTop } from "@/components/ui/ScreenHeader";

type PushedScroll = Pick<ScrollViewProps, "onScroll" | "scrollEventThrottle">;

/** Set inside a tab screen that the new look opens as a pushed screen instead: what its scroll reports to, so the title can move into the top bar. */
const Pushed = createContext<PushedScroll | null>(null);
export const usePushed = () => useContext(Pushed) != null;
export const usePushedScroll = () => useContext(Pushed);

/** Shows a tab's screen as a pushed one: under the header, with no tab bar to clear. */
export function PushedTab({ title, children }: { title: string; children: ReactNode }) {
  const top = useScreenContentTop();
  const { collapsed, scrollProps } = useLargeTitle();
  return (
    <Pushed.Provider value={scrollProps}>
      <CompactTitle title={title} visible={collapsed} />
      <View className="flex-1 bg-canvas" style={{ paddingTop: top }}>{children}</View>
    </Pushed.Provider>
  );
}

/** Where a tab screen's content starts: under the clock, or right away when pushed (PushedTab has cleared the header). */
export function useTabContentTop(): number {
  const insets = useSafeAreaInsets();
  return usePushed() ? 0 : insets.top + 12;
}
