import { redirect } from "next/navigation";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUserId } from "@/lib/session";
import { calmLook } from "@/lib/lookServer";
import { todayFor } from "@/lib/userTimezone";
import { cashFlowTrend } from "@/lib/analytics";
import { categoryMonths } from "@/lib/spendingRoom";
import type { CategoryMonths } from "@tally/core/spendingRoom";
import { forecastFor } from "@/lib/forecast";
import { listUserCategories } from "@/lib/userCategories";
import { formatCents } from "@tally/core/money";
import { monthLastDay } from "@tally/core/budgetMath";
import { CashFlowChart } from "@/components/charts/CashFlowChart";
import { Meter, More, Notice, Panel, monthName, shortDay, utc } from "@/components/calm/ui";
import { EventMark, categoryTone } from "@/components/calm/tone";
import { CategoryAvatar } from "@/components/transactions/CategoryAvatar";
import Link from "next/link";

export const metadata = { title: "Spending · Tally" };

const SHOWN = 6;

/** The calm look's Spending tab. Without it, this address is Budgets. */
export default async function SpendingPage() {
  const userId = await requireUserId();
  if (!(await calmLook())) redirect("/budgets");
  const today = await todayFor(userId);
  const month = `${today.slice(0, 7)}-01`;
  const [rows, forecast, cash, recent, [review], cats] = await Promise.all([
    categoryMonths(userId),
    forecastFor(userId, 30),
    cashFlowTrend(userId, 12),
    db.query.transactions.findMany({ where: eq(schema.transactions.userId, userId), orderBy: (t) => [desc(t.postedDate), desc(t.createdAt)], limit: 6 }),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.transactions)
      .where(and(eq(schema.transactions.userId, userId), eq(schema.transactions.reviewed, false), eq(schema.transactions.isTransfer, false), gte(schema.transactions.postedDate, month))),
    listUserCategories(userId),
  ]);
  const catOf = new Map(cats.map((c) => [c.id, c]));
  const spent = cash.at(-1)?.spend ?? 0;
  const budgeted = rows.filter((r) => r.budget != null);
  const left = budgeted.reduce((s, r) => s + r.budget! - r.spent, 0);
  const total = budgeted.reduce((s, r) => s + r.budget!, 0);
  const days = Number(monthLastDay(month).slice(8)) - Number(today.slice(8)) + 1;
  const used = rows.filter((r) => r.spent > 0 || r.budget != null);
  const bills = forecast.events.filter((e) => e.amount < 0).slice(0, 5);
  const toReview = review?.count ?? 0;

  return (
    <div className="ui-page cm">
      {toReview > 0 && <Notice href="/transactions?review=1&queue=1" action="Review">{toReview} new transaction{toReview === 1 ? "" : "s"} to check</Notice>}
      <h1 className="cm-label">Spent in {monthName(month)}</h1>
      <p className="cm-big tabular">{formatCents(spent)}</p>
      <p className="cm-sub">
        {total > 0 ? (
          <>{left >= 0 ? `${formatCents(left)} left of ${formatCents(total)}` : `${formatCents(-left)} over your ${formatCents(total)}`} in budgets, with {days} day{days === 1 ? "" : "s"} to go.</>
        ) : (
          <><Link href="/budgets">Set budgets</Link> to see what&apos;s left as the month goes.</>
        )}
      </p>
      <div className="cm-cols even">
        <Panel title="Where it's going" action={<More href="/budgets">Edit budgets</More>}>
          {used.length === 0 && <p className="cm-note">Nothing spent yet this month.</p>}
          <ul className="cm-list">{used.slice(0, SHOWN).map((r) => <CategoryRow key={r.id} row={r} />)}</ul>
          {used.length > SHOWN && (
            <details className="cm-rest">
              <summary>Show {used.length - SHOWN} more</summary>
              <ul className="cm-list">{used.slice(SHOWN).map((r) => <CategoryRow key={r.id} row={r} />)}</ul>
            </details>
          )}
        </Panel>
        <div className="cm-stack">
          <Panel title="Latest" action={<More href="/transactions">All transactions</More>}>
            {recent.length === 0 && <p className="cm-note">Your transactions show up here once a bank is connected.</p>}
            <ul className="cm-soon">
              {recent.map((t) => (
                <li key={t.id}>
                  <CategoryAvatar categoryName={t.categoryId && catOf.get(t.categoryId)?.name} pfcDetailed={t.pfcDetailed} colorSlot={t.categoryId ? catOf.get(t.categoryId)?.colorSlot : null} isTransfer={t.isTransfer} uncategorized={!t.categoryId} size={32} />
                  <span>{t.merchantName ?? t.name}<small>{t.isTransfer ? "Transfer" : ((t.categoryId && catOf.get(t.categoryId)?.name) || "Needs a category")}, {utc(t.postedDate, { month: "short", day: "numeric" })}</small></span>
                  <span className={t.amount > 0 ? "tabular cm-gain" : "tabular"}>{formatCents(t.amount, { signed: true })}</span>
                </li>
              ))}
            </ul>
          </Panel>
          {bills.length > 0 && (
            <Panel title="Going out soon" action={<More href="/subscriptions">All bills</More>}>
              <ul className="cm-soon">
                {bills.map((e) => (
                  <li key={`${e.date}${e.sourceId}${e.label}`}>
                    <EventMark kind={e.kind} />
                    <span>{e.label}<small>{shortDay(e.date)}</small></span>
                    <span className="tabular">{formatCents(e.amount, { signed: true })}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>
      <Panel title="Money in and out">
        {/* Twelve labels collide on a phone. */}
        <div className="mt-4 lg:hidden"><CashFlowChart months={cash.slice(-6)} /></div>
        <div className="mt-4 hidden lg:block"><CashFlowChart months={cash} /></div>
      </Panel>
    </div>
  );
}

function CategoryRow({ row: r }: { row: CategoryMonths }) {
  const over = r.budget != null && r.spent > r.budget;
  return (
    <li>
      <Link href={`/spending/${r.id}`} className="cm-cat" style={categoryTone(r.colorSlot)}>
        <CategoryAvatar categoryName={r.name} colorSlot={r.colorSlot} size={36} />
        <span className="cm-cat-body">
          <span><b>{r.name}</b><span className="tabular">{formatCents(r.spent)}</span></span>
          {r.budget != null && <Meter value={r.spent} of={r.budget} />}
          <span>
            <small className={over ? "tabular cm-over" : "tabular"}>{r.budget == null ? "No budget" : `${formatCents(Math.abs(r.budget - r.spent))} ${over ? "over" : "left of"} ${formatCents(r.budget)}`}</small>
            {r.room && r.spent > r.room.usual * 1.05 && <small className="cm-late">More than usual</small>}
          </span>
        </span>
      </Link>
    </li>
  );
}
