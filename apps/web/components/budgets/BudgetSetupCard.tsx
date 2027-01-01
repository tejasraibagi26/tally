"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatCents } from "@tally/core/money";
import type { MonthContext } from "@tally/core/budgetView";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { InlineError } from "@/components/ui/InlineError";
import type { UnbudgetedSpend } from "@/lib/budgets";

export interface SetupSummary {
  copy: { fromMonth: string; count: number; total: number } | null;
  average: { count: number; total: number } | null;
}

function monthName(month: string) {
  return new Date(`${month}T00:00:00`).toLocaleDateString(undefined, { month: "long" });
}

/** A month with no budgets yet: start from last month's, or from the 3-month averages. */
export function BudgetSetupCard({ month, ctx, setup, unbudgeted }: { month: string; ctx: MonthContext; setup: SetupSummary | null; unbudgeted: UnbudgetedSpend[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<"copy" | "average" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(source: "copy" | "average") {
    setBusy(source);
    setError(null);
    try {
      const res = await fetch("/api/budgets/setup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ month, source }) });
      if (!res.ok) throw new Error("Failed");
      router.refresh();
    } catch {
      setError("Couldn't set up this month. Try again.");
    } finally {
      setBusy(null);
    }
  }

  const spent = unbudgeted.reduce((s, u) => s + u.spend, 0);
  return (
    <Card className="p-8 flex flex-col items-start gap-4 max-w-[560px]">
      <h2 className="m-0 font-display text-[28px] font-normal text-text">Set up {monthName(month)}</h2>
      <p className="m-0 text-[15px] leading-relaxed text-text-2">
        {setup?.copy || setup?.average ? "Start from what you did before. You can adjust any amount after." : "Add a budget for a category to start tracking spending against a limit."}
        {ctx.phase !== "future" && spent > 0 && ` You've spent ${formatCents(spent)} so far this month.`}
      </p>
      {setup?.copy && (
        <Button size="lg" onClick={() => run("copy")} loading={busy === "copy"} disabled={busy === "average"}>
          {`Copy ${monthName(setup.copy.fromMonth)} · ${setup.copy.count} budgets, ${formatCents(setup.copy.total)}`}
        </Button>
      )}
      {setup?.average && (
        <Button variant="secondary" size="lg" onClick={() => run("average")} loading={busy === "average"} disabled={busy === "copy"}>
          {`Use 3-month averages · ${formatCents(setup.average.total)}`}
        </Button>
      )}
      {error && <InlineError>{error}</InlineError>}
    </Card>
  );
}
