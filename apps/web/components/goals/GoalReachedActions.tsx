"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/cn";
import { showToast } from "@/lib/toast";

/**
 * A reached goal's one button, and "Not now", which hides both here and in
 * the app (POST /api/goals/skip). Goals still has the forms.
 */
export function GoalReachedActions({ action, canSkip, hero }: { action: { href: string; label: string }; canSkip: boolean; hero: boolean }) {
  const router = useRouter();
  const [hidden, setHidden] = useState(false);

  async function skip() {
    setHidden(true);
    const ok = await fetch("/api/goals/skip", { method: "POST" }).then((r) => r.ok, () => false);
    if (ok) return router.refresh();
    setHidden(false);
    showToast("Couldn't save that. Try again.", "negative");
  }

  if (hidden) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Link
        href={action.href}
        className={cn(
          "ui-btn inline-flex items-center h-9 px-4 rounded-control text-[15px] font-medium",
          hero ? "bg-text text-[var(--hero-bg)]" : "ui-btn-primary bg-brand text-on-brand hover:bg-brand-hover",
        )}
      >
        {action.label}
      </Link>
      {canSkip && (
        <button type="button" onClick={skip} className="inline-flex items-center h-9 px-1 text-[15px] font-medium text-text-2 hover:text-text">
          Not now
        </button>
      )}
    </div>
  );
}
