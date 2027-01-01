import { shiftMonth } from "@tally/core/budgetMath";
import { dayWord } from "@tally/core/homeView";
import type { ForecastEvent } from "@tally/core/forecast";
import { formatCents } from "@tally/core/money";
import { CategoryAvatar } from "@/components/transactions/CategoryAvatar";
import { useTransactions } from "@/lib/queries/transactions";
import { useRouter } from "@/lib/useAppRouter";
import { EventMark } from "./tone";
import { Line, More, Note, Panel, shortDay, usePrivateCents } from "./ui";

/** The last few transactions, on Home and Spending. */
export function Latest({ today }: { today: string }) {
  const router = useRouter();
  // The list is this month's unless it's given dates, and early in a month that leaves it short.
  const page = useTransactions({ from: shiftMonth(`${today.slice(0, 7)}-01`, -1), to: today }).data?.pages[0];
  if (!page) return null;
  return (
    <Panel title="Latest" action={<More href="/transactions">All transactions</More>}>
      {page.items.length === 0 && <Note className="mt-2">Your transactions show up here once a bank is connected.</Note>}
      {page.items.slice(0, 5).map((t, i) => (
        <Line
          key={t.id}
          first={i === 0}
          lead={<CategoryAvatar categoryName={t.categoryName} pfcDetailed={t.pfcDetailed} colorSlot={t.categoryColorSlot} isTransfer={t.isTransfer ?? false} uncategorized={!t.categoryName} size={36} />}
          gain={t.amount > 0}
          onPress={() => router.push(`/(tabs)/transactions/${t.id}`)}
          name={t.merchantName ?? t.name}
          note={`${t.isTransfer ? "Transfer" : (t.categoryName ?? "Needs a category")}, ${dayWord(t.postedDate, today)}`}
          amount={formatCents(t.amount, { signed: true })}
        />
      ))}
    </Panel>
  );
}

/** Money on its way, in or out. */
export function Events({ events }: { events: ForecastEvent[] }) {
  const money = usePrivateCents();
  return events.map((e, i) => <Line key={`${e.date}${e.sourceId}${e.label}`} first={i === 0} lead={<EventMark kind={e.kind} />} gain={e.amount > 0} name={e.label} note={shortDay(e.date)} amount={e.amount > 0 ? money(e.amount, true) : formatCents(e.amount, { signed: true })} />);
}
