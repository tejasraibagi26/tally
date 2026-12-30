import "../global.css";
import { useEffect, useMemo, useState } from "react";
import { Stack, ThemeProvider, DarkTheme, DefaultTheme, type NativeStackHeaderProps } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "nativewind";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { QueryClientProvider, useIsFetching } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { Platform, View, useWindowDimensions } from "react-native";
import { AuthProvider, useAuth } from "@/lib/AuthContext";
import { TransparentHeader } from "@/components/ui/ScreenHeader";
import { PrivacyProvider } from "@/lib/PrivacyContext";
import { resetAppIcon } from "@/lib/appIcon";
import { scheduleInstallExpiryReminders } from "@/lib/installExpiry";
import { popVars } from "@/theme/pop";
import { calmVars } from "@/theme/calm";
import { useCalmLook } from "@/lib/look";
import { GLASS_FORM_SHEET_IOS } from "@/components/ui/nativeBlur";
import { queryClient } from "@/lib/queryClient";
import { hasRestoredData } from "@/lib/offlineCache";
import { fontsToLoad } from "@/theme/fonts";
import { applyStoredAppearanceModeSync } from "@/theme/appearance";
import { useThemeColors } from "@/theme/useThemeColors";
import { useResponsiveFontScale } from "@/theme/responsiveFont";
import { moreSheetDetent } from "@/lib/moreSheet";
import { OfflinePill } from "@/components/OfflinePill";
import { BootSplash, PrivacyCover } from "@/components/BootSplash";

SplashScreen.preventAutoHideAsync();
// Before anything renders, so the first frame is already in the chosen theme.
applyStoredAppearanceModeSync();

// Longest the boot screen waits on first data before letting go anyway.
const BOOT_DATA_TIMEOUT_MS = 6000;
// With saved data to open on, a slow or missing connection isn't worth waiting out.
const BOOT_SAVED_DATA_TIMEOUT_MS = 2500;

/**
 * True once the first screen's initial queries have settled (or after
 * BOOT_DATA_TIMEOUT_MS). Fetches only start once the navigator mounts the
 * screen, so "nothing fetching" right at mount doesn't count -- it has to
 * have seen a fetch start, or the boot draw's ~1.2s has to pass with none.
 */
function useInitialDataSettled(active: boolean): boolean {
  const fetching = useIsFetching();
  const [sawFetch, setSawFetch] = useState(false);
  const [graceOver, setGraceOver] = useState(false);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (fetching > 0) setSawFetch(true);
  }, [fetching]);

  useEffect(() => {
    if (!active) return;
    const grace = setTimeout(() => setGraceOver(true), 1200);
    const cap = setTimeout(() => setTimedOut(true), hasRestoredData() ? BOOT_SAVED_DATA_TIMEOUT_MS : BOOT_DATA_TIMEOUT_MS);
    return () => {
      clearTimeout(grace);
      clearTimeout(cap);
    };
  }, [active]);

  if (!active) return false;
  return timedOut || (fetching === 0 && (sawFetch || graceOver));
}

function RootNavigator() {
  const { status, isLocked, isCovered } = useAuth();
  const [fontsLoaded] = useFonts(fontsToLoad);
  const { colorScheme } = useColorScheme();
  const colors = useThemeColors();
  // Tally Pop's CSS variables on a root view restyle every className
  // beneath it; useThemeColors covers raw hex.
  // An install that chose the classic look before it was retired (mobile
  // v2.10.0) may still show the "Classic" home-screen icon: put Pop's back.
  useEffect(() => {
    void resetAppIcon();
    // iOS sideloaded builds lapse after 7 days: remind before they do.
    void scheduleInstallExpiryReminders();
  }, []);
  // React Navigation's theme drives the native chrome: its \`dark\` flag sets the
  // iOS header's userInterfaceStyle (the Liquid Glass back button and bar) and
  // its colors paint the stack and tab containers. Without a ThemeProvider it
  // fell back to the light DefaultTheme, so in Dark Mode the header glass
  // rendered light and the tab container was light grey under the tab bar.
  // Built from the app's own tokens and following the active scheme.
  const isDark = colorScheme === "dark";
  const calm = useCalmLook();
  const navTheme = useMemo(() => {
    const base = isDark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      dark: isDark,
      colors: {
        ...base.colors,
        primary: colors.brand!,
        background: colors.canvas!,
        card: colors.surface!,
        text: colors.text!,
        border: colors.border!,
        notification: colors.negative!,
      },
    };
  }, [isDark, colors]);
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const fontScale = useResponsiveFontScale();
  // The More sheet's height as a fraction of the screen, from its actual
  // content rather than a fixed guess (see lib/moreSheet.ts).
  const moreDetent = moreSheetDetent({ windowHeight, fontScale, bottomInset: insets.bottom });

  // The native splash is background-only (no mark); BootSplash takes over
  // on the same background as soon as JS is running and draws the mark.
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  const shellReady = fontsLoaded && status !== "loading";
  // Signed out or locked: the login/lock screen needs no data. Signed in:
  // hold until Overview's first queries land, so the app opens on real
  // numbers instead of skeletons.
  const needsData = shellReady && status === "authenticated" && !isLocked;
  const dataSettled = useInitialDataSettled(needsData);
  const bootReady = shellReady && (!needsData || dataSettled);
  const [bootDone, setBootDone] = useState(false);
  const bootSplash = !bootDone && <BootSplash ready={bootReady} showWordmark={fontsLoaded} onDone={() => setBootDone(true)} />;


  // The title is on the page (ui/LargeTitle), which puts it in the bar once
  // it scrolls away; the bar starts empty.
  // Transparent on both platforms: iOS's native header, Android's own
  // TransparentHeader (ScreenHeader.tsx) -- the native Android toolbar
  // couldn't be made transparent reliably.
  const pushedScreenOptions = (title: string) =>
    Platform.OS === "android"
      ? { headerShown: true, headerTransparent: true, title, headerTitle: () => null, header: (props: NativeStackHeaderProps) => <TransparentHeader {...props} /> }
      : {
          headerShown: true,
          headerTransparent: true,
          headerStyle: { backgroundColor: "transparent" },
          title,
          headerTitle: () => null,
          headerBackTitle: "",
          // iOS 26 turns on a full-screen back swipe by default, which takes
          // a sideways drag on a chart (Forecast, Goals, Investments) and
          // pops the screen instead of scrubbing. Back stays on the edge
          // swipe and the header button.
          fullScreenGestureEnabled: false,
        };

  // BootSplash stays at the same spot in the tree across the !shellReady ->
  // ready switch, so its animation isn't remounted (restarted) mid-draw.
  return (
    <>
      {shellReady ? (
        <>
          <StatusBar style="auto" />
          <View style={[{ flex: 1 }, (calm ? calmVars : popVars)[isDark ? "dark" : "light"]]}>
          <ThemeProvider value={navTheme}>
          <Stack
            screenOptions={{
              headerShown: false,
              headerBackTitle: "Back",
              headerBackButtonDisplayMode: "minimal",
              headerStyle: { backgroundColor: colors.surface },
              headerTintColor: colors.text,
              headerTitleStyle: { color: colors.text },
              headerTitleAlign: "left",
            }}
          >
            {/* Split from the authenticated branch below rather than an overlay
                on top of it -- (tabs) and the pushed screens are never mounted
                while locked, so there's nothing for a screenshot/app-switcher
                preview (or just a glance at the screen) to leak underneath the
                lock screen. */}
            <Stack.Protected guard={status === "authenticated" && isLocked}>
              <Stack.Screen name="lock" />
            </Stack.Protected>
            <Stack.Protected guard={status === "authenticated" && !isLocked}>
              <Stack.Screen name="(tabs)" />
              {/* A true content-sized bottom sheet (native detents), not a full-screen
                  modal -- fixes both the giant dead space below the last row and the
                  "feels like a full page" complaint. Rows close this sheet (router.back())
                  before pushing their destination (see more.tsx), so those screens open
                  as plain pushes from (tabs) rather than nesting inside this presentation
                  context -- pushing directly from within a modal/sheet would otherwise
                  carry its sheet chrome (rounded corners, swipe-to-dismiss) along too.
                  headerShown is off here (unlike the other screens below) because
                  react-native-screens' formSheet header floats over the content
                  instead of reserving space for it -- more.tsx renders its own
                  "More" label inline instead. */}
              <Stack.Screen
                name="more"
                options={{
                  presentation: "formSheet",
                  // "fitToContents" left a persistent gap between the sheet's
                  // measured height and the true screen edge (a react-native-screens
                  // auto-sizing quirk) -- an explicit fraction sizes the sheet
                  // deterministically and sits flush to the bottom instead.
                  sheetAllowedDetents: [moreDetent],
                  sheetInitialDetentIndex: 0,
                  sheetGrabberVisible: true,
                  // iOS 26 floats this sheet, and the radius applies to all four
                  // corners: 24 was tighter than the display's own corners, which
                  // clipped the bottom two. 44 sits concentric with them. (Leaving
                  // it unset stopped the sheet floating -- flush to the bottom,
                  // build line pushed off-screen.)
                  sheetCornerRadius: Platform.OS === "ios" ? 44 : 24,
                  // iOS: clear, so the system sheet's frosted glass shows through
                  // (see-through like Spotify's); more.tsx draws no background there.
                  ...(Platform.OS === "ios" ? { contentStyle: { backgroundColor: "transparent" } } : {}),
                  sheetExpandsWhenScrolledToEdge: false,
                  headerShown: false,
                }}
              />
              {/* Pushed screens get an always-fixed header (title left-aligned
                  next to the back control; never part of the ScrollView, so the
                  back control can't drift on scroll the way a hand-rolled
                  absolutely-positioned chevron once did). It's transparent on
                  both platforms and reserves no layout space -- screens pad
                  their content by useScreenContentTop (ScreenHeader.tsx):
                  - iOS: the native header with headerTransparent, keeping iOS's
                    own back control (e.g. iOS 26's glass pill).
                  - Android: TransparentHeader, a plain JS view with no
                    background (back arrow, title, headerRight). The native
                    Android toolbar rendered a solid bar even with
                    headerTransparent (tested on-device), so it's replaced
                    rather than restyled. Mobile v1.9.2.
                  Per-screen actions (FIRE's Save, Investments' Sync) are
                  headerRight, set from inside each screen via its own
                  <Stack.Screen options={{...}}/> -- TransparentHeader renders
                  them on Android. */}
              {/* The new look's own: Transactions and Budgets open from Spending
                  there, so their screens are pushed (lib/useAppRouter.ts). The
                  sheet and review match (tabs)/transactions/_layout.tsx. */}
              <Stack.Screen name="all-transactions" options={pushedScreenOptions("Transactions")} />
              <Stack.Screen name="all-budgets" options={pushedScreenOptions("Budgets")} />
              <Stack.Screen name="category/[id]" options={pushedScreenOptions("Category")} />
              <Stack.Screen
                name="transaction/[id]"
                options={Platform.OS === "ios" ? { ...GLASS_FORM_SHEET_IOS, sheetAllowedDetents: [0.92], sheetInitialDetentIndex: 0 } : { presentation: "modal" }}
              />
              <Stack.Screen name="review" options={{ presentation: "fullScreenModal" }} />
              <Stack.Screen name="forecast" options={pushedScreenOptions("Forecast")} />
              <Stack.Screen name="goals" options={pushedScreenOptions("Goals")} />
              <Stack.Screen name="subscriptions" options={pushedScreenOptions("Bills")} />
              <Stack.Screen name="cards" options={pushedScreenOptions("Credit cards")} />
              <Stack.Screen name="loans" options={pushedScreenOptions("Loans")} />
              <Stack.Screen name="account/[id]" options={pushedScreenOptions("Account")} />
              <Stack.Screen name="rules" options={pushedScreenOptions("Rules")} />
              <Stack.Screen name="card/[id]" options={pushedScreenOptions("Card")} />
              <Stack.Screen name="investments" options={pushedScreenOptions("Investments")} />
              <Stack.Screen name="investment-holdings" options={pushedScreenOptions("Holdings")} />
              <Stack.Screen name="settings" options={pushedScreenOptions("Settings")} />
              <Stack.Screen name="income-schedules" options={pushedScreenOptions("Income")} />
              <Stack.Screen name="api-tokens" options={pushedScreenOptions("API tokens")} />
              <Stack.Screen name="alerts" options={pushedScreenOptions("Alerts")} />
              <Stack.Screen name="safe-to-spend" options={pushedScreenOptions("Safe to spend")} />
              <Stack.Screen name="year-in-review" options={pushedScreenOptions("Year in review")} />
              <Stack.Screen name="tags" options={pushedScreenOptions("Tags")} />
              <Stack.Screen name="tag/[tag]" options={pushedScreenOptions("Tag")} />
              <Stack.Screen name="changelog" options={pushedScreenOptions("Changelog")} />
            </Stack.Protected>
            <Stack.Protected guard={status === "unauthenticated"}>
              <Stack.Screen name="login" />
            </Stack.Protected>
          </Stack>
          <OfflinePill />
          </ThemeProvider>
          </View>
        </>
      ) : (
        <View className="flex-1 bg-canvas" />
      )}
      {bootSplash}
      {isCovered && <PrivacyCover />}
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <PrivacyProvider>
              <RootNavigator />
            </PrivacyProvider>
          </AuthProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
