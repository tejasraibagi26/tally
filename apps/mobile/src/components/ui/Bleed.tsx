import type { ReactNode } from "react";
import { View } from "react-native";

/**
 * Charts run edge to edge of their card: this cancels the container's side
 * padding (`inset`, its px value). Charts here size themselves from onLayout, so they
 * simply measure wider. Pop Calm's cards have no outline to stop
 * short of, so it cancels all of it.
 */
export function Bleed({ inset = 20, children }: { inset?: number; children: ReactNode }) {
  return <View style={{ marginHorizontal: -inset }}>{children}</View>;
}
