"use client";

import { formatCents } from "@tally/core/money";
import { StatusBadge, type Status } from "@/components/ui/StatusBadge";
import { NextDueDateEditor } from "@/components/subscriptions/NextDueDateEditor";
import { AmortizeToggle } from "@/components/subscriptions/AmortizeToggle";
import { RemoveBillButton } from "@/components/subscriptions/RemoveBillButton";
import { accountDisplayName } from "@tally/core/accountName";

const FREQUENCY_LABEL: Record<string, string> = {
  weekly: "Weekly",
  biweekly: "Every 2 weeks",
  monthly: "Monthly",
  quarterly: "Quarterly",
  annual: "Annual",
};

/** Only the exceptions: an active bill is the normal case and says nothing. */
function ExceptionBadge({ s }: { s: SubscriptionStream }) {
  let badge: { status: Status; label: string } | null = null;
  // "Manual" is a real "Add a bill" entry; "Your date" is a detected bill
  // whose next date was changed by hand.
  if (s.manualNextDueDate) badge = { status: "syncing", label: s.isManual ? "Manual" : "Your date" };
  else if (s.status === "at_risk") badge = { status: "warning", label: "At risk" };
  else if (s.status !== "active") badge = { status: "critical", label: "Cancelled" };
  return badge && <StatusBadge {...badge} />;
}

/** "2027-01-01" → "Jan 1", with the year once it's more than six months out. */
function dueDate(iso: string | null, today: string): string {
  if (!iso) return "—";
  const far = Date.parse(iso) - Date.parse(today) > 183 * 86_400_000;
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: far ? "numeric" : undefined, timeZone: "UTC" });
}

function cadence(s: SubscriptionStream): string {
  return s.amortizeMonthly ? `Every ${s.amortizeMonths} months` : (FREQUENCY_LABEL[s.frequency] ?? s.frequency);
}

export interface SubscriptionStream {
  id: string;
  description: string | null;
  merchantKey: string;
  averageAmount: number;
  frequency: string;
  predictedNextDate: string | null;
  manualNextDueDate: string | null;
  status: string;
  isManual: boolean;
  amortizeMonthly: boolean;
  amortizeMonths: number;
  accountName: string | null;
  accountNickname: string | null;
  accountMask: string | null;
  categoryName: string | null;
  categoryColorSlot: number | null;
}

/** Offered for any charge that recurs less often than monthly (a prepaid
 *  3/6/9/12-month plan), or one already spread. */
function Spread({ s }: { s: SubscriptionStream }) {
  if (!(s.amortizeMonthly || s.frequency === "annual" || s.frequency === "quarterly") || s.averageAmount >= 0) return null;
  return <AmortizeToggle streamId={s.id} amortizeMonthly={s.amortizeMonthly} amortizeMonths={s.amortizeMonths} />;
}

function Actions({ s }: { s: SubscriptionStream }) {
  const name = s.description ?? s.merchantKey;
  return (
    <span className="flex items-center gap-1">
      <NextDueDateEditor
        streamId={s.id}
        description={name}
        detail={`${cadence(s).toLowerCase()} · ${formatCents(Math.abs(s.averageAmount))}`}
        predictedNextDate={s.predictedNextDate}
        manualNextDueDate={s.manualNextDueDate}
      />
      <RemoveBillButton streamId={s.id} description={name} />
    </span>
  );
}

const amountTone = (s: SubscriptionStream) => (s.averageAmount > 0 ? "text-positive" : "text-text");

// The same columns in the header and every row. A full literal, so
// Tailwind's scanner finds it.
const COLUMNS = "grid grid-cols-[minmax(170px,1fr)_140px_170px_110px_110px_90px_64px] gap-3 items-center px-4";

/**
 * Bills as a table where all of it fits (xl and up), and as stacked rows
 * below that, so the amount and date are never scrolled out of view.
 * `today` is in the user's timezone.
 */
export function SubscriptionsTable({ streams, today }: { streams: SubscriptionStream[]; today: string }) {
  return (
    <>
      <ul className="xl:hidden m-0 p-0 list-none">
        {streams.map((s) => (
          <li key={s.id} className="flex items-start gap-3 px-4 py-3 border-b border-border last:border-b-0">
            <span className="flex-1 flex flex-col gap-1 min-w-0">
              <span className="text-[15px] text-text truncate">{s.description ?? s.merchantKey}</span>
              <span className="text-[13.5px] text-text-3">{[cadence(s), s.categoryName].filter(Boolean).join(" · ")}</span>
              <span className="flex flex-wrap items-center gap-1.5 empty:hidden">
                <ExceptionBadge s={s} />
                <Spread s={s} />
              </span>
            </span>
            <span className="flex flex-col items-end gap-1 flex-none">
              <span className={`text-[15px] tabular ${amountTone(s)}`}>{formatCents(s.averageAmount, { signed: true })}</span>
              <span className="text-[13.5px] text-text-2 tabular">{dueDate(s.manualNextDueDate ?? s.predictedNextDate, today)}</span>
            </span>
            <Actions s={s} />
          </li>
        ))}
      </ul>

      <div className="hidden xl:block">
        <div className={`${COLUMNS} py-2.5 bg-surface-2 border-b border-border text-xs font-medium uppercase tracking-wide text-text-3`}>
          <span>Merchant</span>
          <span>Category</span>
          <span>Account</span>
          <span>Cadence</span>
          <span className="text-right">Amount</span>
          <span>Next date</span>
          <span className="sr-only">Actions</span>
        </div>
        {streams.map((s) => (
          <div key={s.id} className={`${COLUMNS} py-3 border-b border-border last:border-b-0`}>
            <span className="flex flex-col items-start gap-1 min-w-0">
              <span className="max-w-full text-[15px] text-text truncate">{s.description ?? s.merchantKey}</span>
              <ExceptionBadge s={s} />
              <Spread s={s} />
            </span>
            <span className="flex items-center gap-1.5 min-w-0">
              {s.categoryName ? (
                <>
                  <span className="w-1.5 h-1.5 rounded-full flex-none" style={{ background: `var(--series-${s.categoryColorSlot})` }} />
                  <span className="text-[13.5px] text-text-2 truncate">{s.categoryName}</span>
                </>
              ) : (
                <span className="text-[13.5px] text-text-3">—</span>
              )}
            </span>
            <span className="text-[13.5px] text-text-2 truncate">
              {s.accountName ? `${accountDisplayName(s.accountName, s.accountNickname)} ••${s.accountMask ?? "----"}` : "—"}
            </span>
            <span className="text-[13.5px] text-text-2">{cadence(s)}</span>
            <span className={`text-right text-[15px] tabular ${amountTone(s)}`}>{formatCents(s.averageAmount, { signed: true })}</span>
            <span className="text-[13.5px] text-text-2 tabular whitespace-nowrap">{dueDate(s.manualNextDueDate ?? s.predictedNextDate, today)}</span>
            <Actions s={s} />
          </div>
        ))}
      </div>
    </>
  );
}
