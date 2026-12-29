import { Platform } from "react-native";
import { Tabs } from "expo-router";
import { NativeTabs } from "expo-router/unstable-native-tabs";
import { ArrowLeftRight, CalendarRange, ChartPie, Flag, House, Landmark, type LucideIcon } from "lucide-react-native";
import type { SolidIconKey } from "@tally/core/solidIcons";
import { SolidIcon } from "@/components/ui/SolidIcon";
import { AndroidTabBar } from "@/components/AndroidTabBar";
import { useCalmLook } from "@/lib/look";
import { useThemeColors } from "@/theme/useThemeColors";
import { POP_FONTS } from "@/theme/pop";

const { Icon, Label } = NativeTabs.Trigger;

interface Tab {
  name: string;
  title: string;
  icon: LucideIcon;
  /** Android's, for the tab you're on; iOS has its own in `sf`. */
  solid?: SolidIconKey;
  sf: Extract<React.ComponentProps<typeof Icon>, { sf?: unknown }>["sf"];
}

const ACCOUNTS: Tab = { name: "accounts", title: "Accounts", icon: Landmark, sf: { default: "building.columns", selected: "building.columns.fill" } };

const CLASSIC: Tab[] = [
  { name: "index", title: "Overview", icon: House, sf: { default: "house", selected: "house.fill" } },
  { name: "transactions", title: "Transactions", icon: ArrowLeftRight, sf: "arrow.left.arrow.right" },
  { name: "budgets", title: "Budgets", icon: ChartPie, sf: { default: "chart.pie", selected: "chart.pie.fill" } },
  ACCOUNTS,
];

// The new look (lib/look.ts). Transactions and Budgets open from Spending:
// iOS can't navigate to a tab that isn't in the bar, so there they are
// pushed screens (app/all-transactions.tsx, lib/useAppRouter.ts).
const CALM: Tab[] = [
  { name: "index", title: "Goal", icon: Flag, solid: "flag", sf: { default: "flag", selected: "flag.fill" } },
  { name: "spending", title: "Spending", icon: ArrowLeftRight, solid: "arrow-left-right", sf: { default: "arrow.left.arrow.right", selected: "arrow.left.arrow.right.circle.fill" } },
  { ...ACCOUNTS, solid: "landmark" },
  { name: "plan", title: "Plan", icon: CalendarRange, solid: "calendar", sf: { default: "calendar", selected: "calendar.circle.fill" } },
];

// iOS keeps the system tab bar (UITabBarController -- the floating "Liquid
// Glass" pill on iOS 26+). Android's native Material 3 NavigationBar looked
// wrong (small icons, unfamiliar proportions), and react-navigation's stock
// JS bar read as flat and generic, so Android renders its own floating bar
// that matches the iOS pill: components/AndroidTabBar.tsx (mobile v1.15.0).
// Its lucide icons are the same glyphs as the SF Symbols beside them above
// (and web's SideNav). Change both together.
function AndroidTabsLayout({ tabs }: { tabs: Tab[] }) {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => {
        // Every file in (tabs) is a route; only this look's tabs belong in the bar.
        const routes = props.state.routes.filter((r) => tabs.some((t) => t.name === r.name));
        const focused = props.state.routes[props.state.index]?.key;
        const index = Math.max(0, routes.findIndex((r) => r.key === focused));
        return <AndroidTabBar {...props} state={{ ...props.state, routes, index }} />;
      }}
    >
      {tabs.map(({ name, title, icon: TabIcon, solid }) => (
        <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ focused, color, size }) => (focused && solid ? <SolidIcon name={solid} color={color} size={size} /> : <TabIcon color={color} size={size} strokeWidth={1.9} />) }} />
      ))}
    </Tabs>
  );
}

function IosNativeTabsLayout({ tabs }: { tabs: Tab[] }) {
  const colors = useThemeColors();
  // Native labels take a font name, not a className.
  const labelFont = POP_FONTS.ui;
  return (
    <NativeTabs
      tintColor={colors.brand}
      iconColor={{ default: colors["text-3"], selected: colors.brand }}
      // Left unset, iOS 26's floating "Liquid Glass" bar defaults to
      // `minimizeBehavior: "automatic"` -- it auto-shrinks into a
      // compact, severely label-truncated pill once a screen scrolls
      // (confirmed live: "Overview"/"Transactions" collapsed to "Ov…"/
      // "Transa…" on scroll). Pinned to "never" so it always renders at
      // full size.
      minimizeBehavior="never"
      labelStyle={{
        default: { fontFamily: labelFont, fontSize: 10.5, color: colors["text-3"] },
        selected: { fontFamily: labelFont, fontSize: 10.5, color: colors.brand },
      }}
    >
      {tabs.map(({ name, title, sf }) => (
        <NativeTabs.Trigger key={name} name={name}>
          <Icon sf={sf} />
          <Label>{title}</Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}

export default function TabsLayout() {
  const calm = useCalmLook();
  const tabs = calm ? CALM : CLASSIC;
  // Keyed: the bar's tabs can't change under a mounted navigator.
  const key = calm ? "calm" : "classic";
  return Platform.OS === "ios" ? <IosNativeTabsLayout key={key} tabs={tabs} /> : <AndroidTabsLayout key={key} tabs={tabs} />;
}
