"use client";

import { useState } from "react";
import { Switch } from "@/components/ui/Switch";
import { lookCookie } from "@/lib/look";

/** Turns the calm look pilot on or off for this browser (lib/look.ts). Reloads, because the root layout reads it on the server. */
export function CalmLookToggle({ on }: { on: boolean }) {
  const [checked, setChecked] = useState(on);

  function set(next: boolean) {
    setChecked(next);
    document.cookie = lookCookie(next, window.location.protocol === "https:");
    window.location.reload();
  }

  return <Switch checked={checked} onChange={set} label="Try the new look" />;
}
