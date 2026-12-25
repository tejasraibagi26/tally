"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Switch } from "@/components/ui/Switch";
import { showToast } from "@/lib/toast";

/**
 * Switches between the goal view, the default, and the classic pages
 * (users.classic_overview_at via PATCH /api/settings/goal-view).
 *
 * Reloads rather than just refreshing, because the choice is read on the
 * server in three places: Overview, Budgets, and the root layout's
 * data-skin attribute, which a client-side refresh would leave stale.
 */
export function GoalViewToggle({ goalView }: { goalView: boolean }) {
  const router = useRouter();
  const [classic, setClassic] = useState(!goalView);
  const [busy, setBusy] = useState(false);

  async function set(next: boolean) {
    setBusy(true);
    setClassic(next);
    try {
      const res = await fetch("/api/settings/goal-view", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !next }),
      });
      if (!res.ok) throw new Error("Failed");
      router.refresh();
      window.location.reload();
    } catch {
      setClassic(!next);
      setBusy(false);
      showToast("Couldn't change that. Try again.", "negative");
    }
  }

  return <Switch checked={classic} onChange={set} disabled={busy} label="Use the classic Overview and Budgets" />;
}
