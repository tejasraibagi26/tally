import { SettingsGroup, SettingsRow } from "@/components/settings/SettingsLayout";
import { CalmLookToggle } from "@/components/settings/CalmLookToggle";
import { calmLook } from "@/lib/lookServer";

// Settings → Display.
export default async function DisplaySettingsPage() {
  const calm = await calmLook();
  return (
    <SettingsGroup id="display" title="Display" description="How Tally looks.">
      <SettingsRow
        title="Try the new look"
        description="Tally built around your goal: when you will reach it, how this month is going, and where you could save. Every page is still here, in four sections. Applies to this browser, and you can switch back any time."
      >
        <CalmLookToggle on={calm} />
      </SettingsRow>
    </SettingsGroup>
  );
}
