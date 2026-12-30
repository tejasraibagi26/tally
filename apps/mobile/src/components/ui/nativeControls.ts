import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo-modules-core";

type SwiftUI = typeof import("@expo/ui/swift-ui");
type SwiftUIModifiers = typeof import("@expo/ui/swift-ui/modifiers");
type Compose = typeof import("@expo/ui/jetpack-compose");
type ComposeModifiers = typeof import("@expo/ui/jetpack-compose/modifiers");

// The system's own controls through @expo/ui: SwiftUI on iOS, Material 3 on
// Android. Loaded only when this build has the native side, since an
// over-the-air update can reach an older build (the same check as
// nativeBlur.ts). Null means: draw the control ourselves.
function load<T>(os: "ios" | "android", get: () => T): T | null {
  if (Platform.OS !== os || !requireOptionalNativeModule("ExpoUI")) return null;
  try {
    return get();
  } catch {
    return null;
  }
}

/* eslint-disable @typescript-eslint/no-require-imports */
export const swiftUI = load("ios", () => ({
  ui: require("@expo/ui/swift-ui") as SwiftUI,
  modifiers: require("@expo/ui/swift-ui/modifiers") as SwiftUIModifiers,
}));

export const composeUI = load("android", () => ({
  ui: require("@expo/ui/jetpack-compose") as Compose,
  modifiers: require("@expo/ui/jetpack-compose/modifiers") as ComposeModifiers,
}));
/* eslint-enable @typescript-eslint/no-require-imports */
