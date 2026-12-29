import { requireUserId } from "@/lib/session";
import { SettingsGroup, SettingsRow } from "@/components/settings/SettingsLayout";
import { GoalViewToggle } from "@/components/goalview/GoalViewToggle";
import { CalmLookToggle } from "@/components/settings/CalmLookToggle";
import { prefersGoalView } from "@/lib/goalView";
import { calmLook } from "@/lib/lookServer";

const CLASSIC =
  "The earlier Overview and Budgets, without your year-end goal at the center: no goal in the net worth card, no split of your pace, and no goal cost on budgets.";

// Settings → Display.
export default async function DisplaySettingsPage() {
  const userId = await requireUserId();
  const goalView = await prefersGoalView(userId);
  const calm = await calmLook();
  return (
    <SettingsGroup id="display" title="Display" description="How Tally looks, and how Overview and Budgets read.">
      <SettingsRow
        title="Try the new look"
        description="Tally built around your goal: when you will reach it, how this month is going, and where you could save. Every page is still here, in four sections. Applies to this browser, and you can switch back any time."
      >
        <CalmLookToggle on={calm} />
      </SettingsRow>
      <SettingsRow
        title="Classic overview"
        description={calm ? "Used when the new look is off. " + CLASSIC : CLASSIC}
      >
        <GoalViewToggle goalView={goalView} />
      </SettingsRow>
    </SettingsGroup>
  );
}
