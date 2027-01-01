import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { listUserCategories } from "@/lib/userCategories";
import type { ForecastEvent } from "@tally/core/forecast";
import { dayWord } from "@tally/core/homeView";
import { formatCents } from "@tally/core/money";
import { CategoryAvatar } from "@/components/transactions/CategoryAvatar";
import { EventMark } from "./tone";
import { More, Panel, Private, shortDay } from "./ui";

/** The last few transactions, on Home and Spending. */
export async function Latest({ userId, today }: { userId: string; today: string }) {
  const [recent, cats] = await Promise.all([
    db.query.transactions.findMany({ where: eq(schema.transactions.userId, userId), orderBy: (t) => [desc(t.postedDate), desc(t.createdAt)], limit: 5 }),
    listUserCategories(userId),
  ]);
  const catOf = new Map(cats.map((c) => [c.id, c]));
  return (
    <Panel title="Latest" action={<More href="/transactions">All transactions</More>}>
      {recent.length === 0 && <p className="cm-note">Your transactions show up here once a bank is connected.</p>}
      <ul className="cm-soon">
        {recent.map((t) => {
          const cat = t.categoryId ? catOf.get(t.categoryId) : undefined;
          return (
            <li key={t.id}>
              <CategoryAvatar categoryName={cat?.name ?? null} pfcDetailed={t.pfcDetailed} colorSlot={cat?.colorSlot ?? null} isTransfer={t.isTransfer} uncategorized={!t.categoryId} size={36} />
              <span>{t.merchantName ?? t.name}<small>{t.isTransfer ? "Transfer" : (cat?.name ?? "Needs a category")}, {dayWord(t.postedDate, today)}</small></span>
              <span className={t.amount > 0 ? "tabular cm-gain" : "tabular"}>{formatCents(t.amount, { signed: true })}</span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

/** Money on its way, in or out. */
export function Events({ events }: { events: ForecastEvent[] }) {
  return (
    <ul className="cm-soon">
      {events.map((e) => (
        <li key={`${e.date}${e.sourceId}${e.label}`}>
          <EventMark kind={e.kind} />
          <span>{e.label}<small>{shortDay(e.date)}</small></span>
          {e.amount > 0 ? <span className="tabular cm-gain"><Private cents={e.amount} signed /></span> : <span className="tabular">{formatCents(e.amount, { signed: true })}</span>}
        </li>
      ))}
    </ul>
  );
}
