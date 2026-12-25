import { requireUserId } from "@/lib/session";
import { SettingsGroup, SettingsRow } from "@/components/settings/SettingsLayout";
import { GoalViewToggle } from "@/components/goalview/GoalViewToggle";
import { prefersGoalView } from "@/lib/goalView";

// Settings → Display.
export default async function DisplaySettingsPage() {
  const userId = await requireUserId();
  const goalView = await prefersGoalView(userId);
  return (
    <SettingsGroup id="display" title="Display" description="How Overview and Budgets read. Everything else in Tally looks the same either way.">
      <SettingsRow
        title="Classic overview"
        description="The earlier Overview and Budgets, without your year-end goal at the center: no goal in the net worth card, no split of your pace, and no goal cost on budgets."
      >
        <GoalViewToggle goalView={goalView} />
      </SettingsRow>
    </SettingsGroup>
  );
}
