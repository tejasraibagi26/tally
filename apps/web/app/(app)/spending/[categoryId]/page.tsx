import { notFound, redirect } from "next/navigation";
import { requireUserId } from "@/lib/session";
import { calmLook } from "@/lib/lookServer";
import { goalPath } from "@/lib/goalPath";
import { categoryMonths } from "@/lib/spendingRoom";
import { plannedSaving } from "@tally/core/spendingRoom";
import { formatCents } from "@tally/core/money";
import { monthLastDay, shiftMonth } from "@tally/core/budgetMath";
import { Back, Meter, More, Panel, monthName, shortMonth } from "@/components/calm/ui";
import { categoryTone } from "@/components/calm/tone";
import { CategoryAvatar } from "@/components/transactions/CategoryAvatar";
import { SpendLess } from "@/components/calm/SpendLess";

/** One category in the calm look: this month, what if it were less, and its last six months. */
export default async function CategoryPage({ params }: { params: Promise<{ categoryId: string }> }) {
  const userId = await requireUserId();
  if (!(await calmLook())) redirect("/budgets");
  const { categoryId } = await params;
  const rows = await categoryMonths(userId);
  const row = rows.find((r) => r.id === categoryId);
  if (!row) notFound();
  const { today, aim } = await goalPath(userId);

  const month = row.months.at(-1)!.month;
  const next = shiftMonth(month, 1);
  const top = Math.max(...row.months.map((m) => m.spend), 1);
  const goal =
    aim && aim.p.pace != null && aim.p.status !== "reached" && aim.p.status !== "ended"
      ? { today, current: aim.p.current, target: aim.goal.targetCents, deadline: aim.goal.deadline, pace: aim.p.pace + plannedSaving(rows, row.id) }
      : null;

  return (
    <div className="ui-page cm" style={categoryTone(row.colorSlot)}>
      <Back href="/spending">Spending</Back>
      <div className="cm-cat-head">
        <CategoryAvatar categoryName={row.name} colorSlot={row.colorSlot} size={56} />
        <div>
          <h1 className="cm-label">{row.name} in {monthName(month)}</h1>
          <p className="cm-big tabular">{formatCents(row.spent)}</p>
        </div>
      </div>
      {row.budget != null && (
        <div className="cm-budget">
          <Meter value={row.spent} of={row.budget} />
          <p className="cm-note">{formatCents(Math.abs(row.budget - row.spent))} {row.spent > row.budget ? "over" : "left of"} {formatCents(row.budget)}</p>
        </div>
      )}
      {row.room && (
        <p className="cm-sub">Your usual month is {formatCents(row.room.usual)}. Your lowest was {formatCents(row.room.low)}, in {monthName(row.room.lowMonth)}.</p>
      )}
      <div className={row.fixed ? undefined : "cm-cols even"}>
        {/* Rent or a power bill isn't spending less by choice. */}
        {!row.fixed && <Panel title="What if you spent less?">
          {row.room ? (
            <SpendLess
              key={`${row.id}:${row.amounts.next}`}
              categoryId={row.id}
              name={row.name}
              usual={row.room.usual}
              start={Math.round((row.amounts.next ?? row.room.low) / 500) * 500}
              planned={row.amounts.next}
              nextMonth={monthName(next)}
              goal={goal}
            />
          ) : (
            <p className="cm-note">Tally needs three full months of spending here to know your usual month.</p>
          )}
        </Panel>}
        <Panel title="Month by month" action={<More href={`/transactions?category=${row.id}&from=${month}&to=${monthLastDay(month)}&transfer=0&excluded=0`}>See transactions</More>}>
          <ol className="cm-bars">
            {row.months.map((m) => (
              <li key={m.month}>
                <span className="tabular">{`$${Math.round(m.spend / 100).toLocaleString("en-US")}`}</span>
                <i className={m.month === row.room?.lowMonth ? "best" : undefined} style={{ height: `${Math.max(1, (m.spend / top) * 150)}px` }} aria-hidden="true" />
                <span>{shortMonth(m.month)}</span>
              </li>
            ))}
          </ol>
          <More href="/budgets">Edit this month&apos;s budget</More>
        </Panel>
      </div>
    </div>
  );
}
