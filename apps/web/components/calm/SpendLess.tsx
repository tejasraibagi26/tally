"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatCents } from "@tally/core/money";
import { arrivalDate, dateMove, timeliness } from "@tally/core/goalPath";
import { showToast } from "@/lib/toast";
import { DEMO_READ_ONLY_CODE } from "@/lib/demo";
import { monthYear } from "./ui";

const STEP = 500;

/** "What if you spent less?": try an amount, see the goal date move, then make it next month's budget. */
export function SpendLess({
  categoryId,
  name,
  usual,
  start,
  planned,
  nextMonth,
  goal,
}: {
  categoryId: string;
  name: string;
  usual: number;
  /** Where the slider opens. */
  start: number;
  /** Next month's budget, when it's already set. */
  planned: number | null;
  nextMonth: string;
  /** Null without a goal, or without enough history for a pace. `pace` includes the other categories' planned cuts. */
  goal: { today: string; current: number; target: number; deadline: string; pace: number } | null;
}) {
  const router = useRouter();
  const [value, setValue] = useState(start);
  const [busy, setBusy] = useState(false);
  const max = Math.max(STEP, Math.ceil((Math.max(usual, start) * 1.2) / STEP) * STEP);
  const freed = usual - value;
  const arrives = goal && arrivalDate(goal.today, goal.current, goal.target, goal.pace + freed);

  const usually = goal && arrivalDate(goal.today, goal.current, goal.target, goal.pace);
  const move = usually && arrives ? dateMove(usually, arrives) : null;

  async function send(method: "PUT" | "DELETE", body: object) {
    const res = await fetch("/api/budgets/plan", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return data as { previous: number | null; seeded: boolean };
    // The demo explains itself (DemoReadOnlyNotice).
    if (data.code !== DEMO_READ_ONLY_CODE) showToast("That didn't save. Try again.", "negative");
    return null;
  }

  async function save() {
    setBusy(true);
    const done = await send("PUT", { categoryId, amount: value }).catch(() => (showToast("That didn't save. Try again.", "negative"), null));
    setBusy(false);
    if (!done) return;
    router.refresh();
    showToast(`${name} is ${formatCents(value)} from ${nextMonth}`, "positive", {
      label: "Undo",
      onPress: async () => {
        const undone = await send("DELETE", { categoryId, previous: done.previous, seeded: done.seeded }).catch(() => null);
        if (undone) router.refresh();
      },
    });
  }

  return (
    <div className="cm-try">
      <p className="cm-lead tabular">{formatCents(value)} <small>a month</small></p>
      <input type="range" min={0} max={max} step={STEP} value={value} onChange={(e) => setValue(Number(e.target.value))} aria-label={`${name} each month`} aria-valuetext={formatCents(value)} />
      <p className="cm-effect" aria-live="polite">
        {Math.abs(freed) < STEP / 2 ? (
          "That's your usual month, so nothing changes."
        ) : (
          <>
            {freed > 0 ? `That frees up ${formatCents(freed)} a month.` : `That's ${formatCents(-freed)} more than usual.`}{" "}
            {goal && (arrives ? <>You&rsquo;d reach your goal in <b>{monthYear(arrives)}</b>, {move ? `${move.span} ${move.later ? "later" : "sooner"}` : timeliness(arrives, goal.deadline)}.</> : "Your goal stays out of reach at that pace.")}
          </>
        )}
      </p>
      <button type="button" className="cm-primary" onClick={save} disabled={busy || value === planned}>
        {value === planned ? `This is your ${nextMonth} budget` : `Make this my ${nextMonth} budget`}
      </button>
    </div>
  );
}
