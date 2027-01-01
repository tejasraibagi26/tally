import { CalendarCheck } from "lucide-react";
import Link from "next/link";
import { formatCents } from "@tally/core/money";
import { monthSummary } from "@tally/core/budgetView";
import { monthLastDay, shiftMonth } from "@tally/core/budgetMath";
import { budgetsToShow, monthFacts } from "@tally/core/homeView";
import { spendAllowance } from "@tally/core/spendAllowance";
import { isActiveCut, isPlannedCut, savingIdeas, type CategoryMonths } from "@tally/core/spendingRoom";
import { featuredReviewYear } from "@tally/core/yearReview";
import { cashFlowTrend } from "@/lib/analytics";
import { getBudgetsForMonth } from "@/lib/budgets";
import { forecastFor } from "@/lib/forecast";
import { goalPath } from "@/lib/goalPath";
import { safeToSpendFor } from "@/lib/safeToSpend";
import { categoryMonths } from "@/lib/spendingRoom";
import { CategoryAvatar } from "@/components/transactions/CategoryAvatar";
import { SyncFreshness } from "@/components/ui/PageHeader";
import { GoalCard } from "./GoalCard";
import { Events, Latest } from "./lists";
import { categoryTone } from "./tone";
import { Meter, More, Notice, Panel, Private, Row, monthName, shortDay, utc } from "./ui";

const SHOWN = 5;

/**
 * The calm look's home: the goal, this month, budgets, what's coming, where
 * you could save and the latest. Every figure has a plain label and one
 * thing to compare it with; the reasoning behind the goal is on its page.
 */
export async function GoalHome({ userId, broken, syncedAt }: { userId: string; broken: string[]; syncedAt: (Date | null)[] }) {
  // Budgets first: reading them fills in a new month, which the rest read.
  const path = await goalPath(userId);
  const { today } = path;
  const month = `${today.slice(0, 7)}-01`;
  const budgets = await getBudgetsForMonth(userId, month);
  const [safe, forecast, categories, cash] = await Promise.all([safeToSpendFor(userId), forecastFor(userId, 30), categoryMonths(userId), cashFlowTrend(userId, 1)]);

  const summary = monthSummary(budgets, { phase: "current", daysElapsed: Number(today.slice(8)), daysInMonth: Number(monthLastDay(month).slice(8)) });
  const facts = monthFacts(
    {
      spent: cash.at(-1)?.spend ?? 0,
      income: cash.at(-1)?.income ?? 0,
      budget: summary,
      allowance: spendAllowance(summary, safe, (c) => formatCents(c)),
      payday: safe.payday,
    },
    (c) => formatCents(c),
  );
  const rows = budgetsToShow(categories);
  const reviewYear = featuredReviewYear(today);

  return (
    <div className="ui-page cm">
      {broken.length > 0 && (
        <Notice href="/accounts" action="Fix it">
          {broken.length === 1 ? `${broken[0]} needs you` : `${broken.length} banks need you`}
        </Notice>
      )}
      {reviewYear != null && <Notice href={`/year-in-review?year=${reviewYear}`} action="See it" icon={CalendarCheck}>Your {reviewYear} in review is ready</Notice>}
      <h1 className="cm-title">{monthName(month)}</h1>
      <p className="cm-when"><span>{utc(today, { weekday: "long", month: "long", day: "numeric" })}</span><SyncFreshness syncedAt={syncedAt} /></p>

      <GoalCard path={path} title="Your goal" action={path.aim && <More href="/goals">See the plan</More>} />

      <Panel title="This month" action={<More href="/spending">Spending</More>}>
        <div className="cm-stats">
          {facts.map((f) => (
            <div key={f.key}>
              <span className="cm-lab">{f.label}</span>
              <strong className={f.over ? "tabular cm-over" : "tabular"}>{f.key === "income" ? <Private cents={f.cents} /> : formatCents(f.cents)}</strong>
              <small className="tabular">{f.note}</small>
            </div>
          ))}
        </div>
      </Panel>

      <div className="cm-pair">
        <Panel title="Budgets" action={<More href="/budgets">{rows.length > SHOWN ? `All ${rows.length} budgets` : rows.length > 0 ? "Budgets" : "Set budgets"}</More>}>
          {rows.length === 0 && <p className="cm-note">Set a budget to see what&apos;s left as the month goes.</p>}
          <ul className="cm-list">
            {rows.slice(0, SHOWN).map((r) => (
              <li key={r.id}>
                <Link href={`/spending/${r.id}`} className="cm-cat" style={categoryTone(r.colorSlot)}>
                  <CategoryAvatar categoryName={r.name} colorSlot={r.colorSlot} size={36} />
                  <span className="cm-cat-body">
                    <span><b>{r.name}</b><strong className={r.spent > r.budget ? "tabular cm-over" : "tabular"}>{formatCents(Math.abs(r.budget - r.spent))} {r.spent > r.budget ? "over" : "left"}</strong></span>
                    <Meter value={r.spent} of={r.budget} />
                    <small className="tabular">{formatCents(r.spent)} of {formatCents(r.budget)}</small>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Coming up" action={<More href="/subscriptions">All bills</More>}>
          {forecast.events.length > 0 ? <Events events={forecast.events.slice(0, SHOWN)} /> : <p className="cm-note">Nothing due in the next 30 days.</p>}
        </Panel>
        <SavePanel rows={categories} month={month} />
        <Latest userId={userId} today={today} />
      </div>
    </div>
  );
}

function SavePanel({ rows, month }: { rows: CategoryMonths[]; month: string }) {
  const ideas = savingIdeas(rows).slice(0, 4);
  const changes = rows.filter((c) => isPlannedCut(c) || isActiveCut(c));
  const avatar = (c: CategoryMonths) => <CategoryAvatar categoryName={c.name} colorSlot={c.colorSlot} size={36} />;
  return (
    <Panel title="Where you could save" id="save">
      {ideas.length > 0 ? (
        <>
          <p className="cm-sum"><strong className="tabular">{formatCents(ideas.reduce((s, c) => s + c.room.room, 0))}</strong> a month, if you matched your cheapest month</p>
          <ul className="cm-list">
            {ideas.map((c) => (
              <Row key={c.id} href={`/spending/${c.id}`} icon={avatar(c)} name={c.name} note={<><span>Usually {formatCents(c.room.usual)},</span> <span>cheapest {formatCents(c.room.low)}</span></>} amount={formatCents(c.room.room)} />
            ))}
          </ul>
        </>
      ) : (
        <p className="cm-note">{rows.some((c) => c.room) ? "Nothing stands out. Your spending is close to your cheapest months." : "After three full months of spending, Tally can compare each month with your cheapest."}</p>
      )}
      {changes.length > 0 && (
        <>
          <h3>Changes you&apos;ve made</h3>
          <ul className="cm-list">
            {changes.map((c) =>
              isPlannedCut(c) ? (
                <Row key={c.id} href={`/spending/${c.id}`} icon={avatar(c)} name={c.name} note={`${formatCents(c.amounts.next!)} from ${shortDay(shiftMonth(month, 1))}`} amount="Planned" />
              ) : (
                <Row key={c.id} href={`/spending/${c.id}`} icon={avatar(c)} name={c.name} note={`${formatCents(c.spent)} of ${formatCents(c.budget!)}`} amount={c.spent > c.budget! ? `${formatCents(c.spent - c.budget!)} over` : `${formatCents(c.budget! - c.spent)} left`} />
              ),
            )}
          </ul>
        </>
      )}
    </Panel>
  );
}
