import { formatCents } from "@tally/core/money";
import { goalDaysLeft, isNearDeadline, monthlyNeed } from "@tally/core/goalMath";
import { arrivalDate, checkpoints, dateMove, timeliness } from "@tally/core/goalPath";
import { monthSummary } from "@tally/core/budgetView";
import { monthLastDay, shiftMonth } from "@tally/core/budgetMath";
import { spendAllowance } from "@tally/core/spendAllowance";
import { featuredReviewYear } from "@tally/core/yearReview";
import { CalendarCheck } from "lucide-react";
import Link from "next/link";
import { getBudgetsForMonth } from "@/lib/budgets";
import { forecastFor } from "@/lib/forecast";
import { goalPath, type GoalPath } from "@/lib/goalPath";
import { safeToSpendFor } from "@/lib/safeToSpend";
import { categoryMonths } from "@/lib/spendingRoom";
import { isActiveCut, isPlannedCut, plannedSaving, savingIdeas, type CategoryMonths } from "@tally/core/spendingRoom";
import { GoalReached } from "@/components/goals/GoalReached";
import { CategoryAvatar } from "@/components/transactions/CategoryAvatar";
import { PathChart } from "./PathChart";
import { SixMonths } from "./SixMonths";
import { EventMark, categoryTone } from "./tone";
import { More, Notice, Panel, Private, Row, monthName, monthYear, shortDay, shortMonth, utc } from "./ui";

/**
 * The calm look's home: when you'll reach the goal, this month, the last six,
 * and where you could save. Net worth itself is on Accounts.
 */
export async function GoalHome({ userId, broken }: { userId: string; broken: string[] }) {
  // Budgets first: reading them fills in a new month, which the rest read.
  const path = await goalPath(userId);
  const { today, months, aim } = path;
  const month = `${today.slice(0, 7)}-01`;
  const budgets = await getBudgetsForMonth(userId, month);
  const [safe, forecast, categories] = await Promise.all([safeToSpendFor(userId), forecastFor(userId, 30), categoryMonths(userId)]);

  const summary = monthSummary(budgets, { phase: "current", daysElapsed: Number(today.slice(8)), daysInMonth: Number(monthLastDay(month).slice(8)) });
  const allowance = spendAllowance(summary, safe, (c) => formatCents(c));
  const need = aim ? monthlyNeed(aim.p) : null;
  const now = months.at(-1)!;
  const progress = now.other != null ? now.saved + now.other : now.saved;
  const full = months.slice(0, -1).filter((m) => m.other != null);
  const hits = need != null ? full.filter((m) => m.saved + m.other! >= need).length : null;
  const reviewYear = featuredReviewYear(today);

  return (
    <div className="ui-page cm">
      {broken.length > 0 && (
        <Notice href="/accounts" action="Fix it">
          {broken.length === 1 ? `${broken[0]} needs you` : `${broken.length} banks need you`}
        </Notice>
      )}
      {reviewYear != null && <Notice href={`/year-in-review?year=${reviewYear}`} action="See it" icon={CalendarCheck}>Your {reviewYear} in review is ready</Notice>}
      <div className="cm-cols">
        <Heading path={path} planned={plannedSaving(categories)} />

        <Panel title="This month">
          <p className="cm-lead"><Private cents={progress} signed={progress < 0} /></p>
          <p className="cm-note">
            {need != null ? <>closer to your goal, of the <Private cents={need} /> you need each month</> : "added to your net worth so far"}
          </p>
          {need != null && need > 0 && (
            <span className="cm-meter two" aria-hidden="true">
              <i style={{ width: `${(Math.max(0, now.saved) / need) * 100}%` }} />
              <i className="mk" style={{ width: `${(Math.max(0, now.other ?? 0) / need) * 100}%` }} />
            </span>
          )}
          <p className="cm-note">
            {now.saved < 0 ? <>You spent <Private cents={-now.saved} /> more than came in.</> : <>You saved <Private cents={now.saved} />.</>}
            {now.other != null && <> Markets and debt {now.other < 0 ? "took" : "added"} <Private cents={Math.abs(now.other)} />.</>}
          </p>
          {allowance && (
            <ul className="cm-list first">
              <Row
                href="/spending"
                name={allowance.state === "short" ? "Cash is short" : "You can spend"}
                note={allowance.reason}
                amount={allowance.state === "short" ? formatCents(allowance.shortBy) : formatCents(allowance.perDay)}
                unit={allowance.state === "short" ? "missing" : "a day"}
              />
            </ul>
          )}
          {forecast.events.length > 0 && (
            <>
              <h3>Coming up</h3>
              <ul className="cm-soon">
                {forecast.events.slice(0, 5).map((e) => (
                  <li key={`${e.date}${e.sourceId}${e.label}`}>
                    <EventMark kind={e.kind} />
                    <span>{e.label}<small>{shortDay(e.date)}</small></span>
                    {e.amount > 0 ? <span className="cm-gain"><Private cents={e.amount} signed /></span> : <span className="tabular">{formatCents(e.amount, { signed: true })}</span>}
                  </li>
                ))}
              </ul>
              <More href="/forecast">Everything coming up</More>
            </>
          )}
        </Panel>

        <Panel title="Your last six months">
          {hits != null && full.length > 0 ? <p className="cm-lead">{hits} of {full.length} on target</p> : null}
          <SavingTrend months={months} />
          <SixMonths months={months} need={need} />
        </Panel>

        <SavePanel rows={categories} month={month} />
      </div>
    </div>
  );
}

function SavingTrend({ months }: { months: GoalPath["months"] }) {
  const full = months.slice(0, -1).filter((m) => m.saved !== 0);
  const a = full[0];
  const b = full.at(-1);
  if (!a || !b || a === b) return null;
  return (
    <p className="cm-note">
      Your own saving went from <Private cents={a.saved} /> in {monthName(a.month)} to <Private cents={b.saved} /> in {monthName(b.month)}.
    </p>
  );
}

function Heading({ path, planned }: { path: GoalPath; planned: number }) {
  const { summary, aim, move, today } = path;
  if (!aim || !summary) {
    return (
      <section className="cm-goal">
        <h1 className="cm-say">Where do you want to get to?</h1>
        <p className="cm-sub">Pick an amount and a date. Tally works out when you&apos;ll get there, and what would get you there sooner.</p>
        <Link href="/goals" className="cm-primary">Set your goal</Link>
      </section>
    );
  }
  const { goal, p, arrives } = aim;
  if (p.status === "reached") {
    return (
      <section className="cm-goal">
        <h1 className="cm-say">You reached your goal.</h1>
        <div className="cm-reached"><GoalReached summary={summary} today={today} /></div>
      </section>
    );
  }

  const withPlan = planned > 0 ? arrivalDate(today, p.current, goal.targetCents, (p.pace ?? 0) + planned) : null;
  const planMove = withPlan && arrives ? dateMove(arrives, withPlan) : null;
  const stop = checkpoints(p.current, goal.targetCents)[0];
  const reachStop = stop != null ? arrivalDate(today, p.current, stop, p.pace) : null;
  const days = goalDaysLeft(p);

  return (
    <section className="cm-goal">
      <p className="cm-label">
        Goal: <Private cents={goal.targetCents} /> by {utc(goal.deadline, { month: "short", year: "numeric" })} <Link href="/goals">Change</Link>
      </p>
      <h1 className="cm-say">
        {p.status === "ended" ? "Your goal date has passed." : arrives ? <>You&rsquo;re heading for {monthYear(arrives)}.</> : p.pace == null ? "Your date is on its way." : p.pace > 0 ? "This goal is a long way off." : "You’re not getting closer yet."}
      </h1>
      {move && p.pace != null && (
        <p className="cm-moved">
          <b className={move.later ? "cm-late" : "cm-gain"}>{move.span} {move.later ? "later" : "sooner"} than it looked a month ago.</b> {" "}
          {move.cause === "pace" ? (
            <>Your usual month is now <Private cents={p.pace} />, {move.later ? "down" : "up"} from <Private cents={move.paceThen} />.</>
          ) : move.added < 0 ? (
            <>Your net worth fell <Private cents={-move.added} /> in that time.</>
          ) : (
            <>Your net worth grew <Private cents={move.added} /> in that time, {move.later ? "less" : "more"} than your usual <Private cents={move.paceThen} />.</>
          )}
        </p>
      )}
      <p className="cm-sub">
        {p.status === "ended" ? (
          <>You were <Private cents={p.gap} /> away. <Link href="/goals">Pick a new date</Link></>
        ) : p.pace == null ? (
          "Tally needs about a month of history to work out when you’ll get there."
        ) : isNearDeadline(p) ? (
          <><Private cents={p.gap} /> to go, with {days} day{days === 1 ? "" : "s"} left.</>
        ) : p.shortBy ? (
          <>{arrives && <>That&rsquo;s {timeliness(arrives, goal.deadline)}. </>}Save <Private cents={p.shortBy} /> more a month to get there on time.</>
        ) : (
          arrives && <>That&rsquo;s {timeliness(arrives, goal.deadline)}. Keep going as you are.</>
        )}
      </p>
      {withPlan && (!arrives || withPlan < arrives) && (
        <p className="cm-moved">
          <b className="cm-gain">With the budgets you set for next month, it&rsquo;s {monthYear(withPlan)}{planMove && `, ${planMove.span} sooner`}.</b> They free up {formatCents(planned)} a month.
        </p>
      )}
      <PathChart path={path} />
      <div className="cm-ends">
        <span><small>Today</small><Private cents={p.current} /></span>
        <span><small>Still to go</small><Private cents={p.gap} /></span>
      </div>
      {stop != null && reachStop && (
        <p className="cm-note">Next checkpoint: <Private cents={stop} /> in {monthYear(reachStop)}</p>
      )}
    </section>
  );
}

function SavePanel({ rows, month }: { rows: CategoryMonths[]; month: string }) {
  const ideas = savingIdeas(rows).slice(0, 4);
  const changes = rows.filter((c) => isPlannedCut(c) || isActiveCut(c));
  const next = shiftMonth(month, 1);
  return (
    <Panel title="Where you could save">
      {ideas.length > 0 ? (
        <>
          <p className="cm-lead tabular">{formatCents(ideas.reduce((s, c) => s + c.room.room, 0))} <small>a month</small></p>
          <p className="cm-note">if these went back to your lowest month</p>
          <ul className="cm-list">
            {ideas.map((c) => (
              <Row
                key={c.id}
                href={`/spending/${c.id}`}
                icon={<CategoryAvatar categoryName={c.name} colorSlot={c.colorSlot} size={36} />}
                name={c.name}
                note={`Usually ${formatCents(c.room.usual)}, ${formatCents(c.room.low)} in ${shortMonth(c.room.lowMonth)}`}
                extra={<Spark row={c} />}
                amount={formatCents(c.room.room)}
                unit="a month"
              />
            ))}
          </ul>
        </>
      ) : (
        <p className="cm-note">{rows.some((c) => c.room) ? "Nothing stands out. Your spending is close to your own lowest months." : "After three full months of spending, Tally can compare each month with your own lowest."}</p>
      )}
      {changes.length > 0 && (
        <>
          <h3>Changes you&apos;ve made</h3>
          <ul className="cm-list">
            {changes.map((c) =>
              isPlannedCut(c) ? (
                <Row key={c.id} href={`/spending/${c.id}`} icon={<CategoryAvatar categoryName={c.name} colorSlot={c.colorSlot} size={36} />} name={c.name} note={`${formatCents(c.amounts.next!)} from ${shortDay(next)}`} amount="Planned" />
              ) : (
                <Row key={c.id} href={`/spending/${c.id}`} icon={<CategoryAvatar categoryName={c.name} colorSlot={c.colorSlot} size={36} />} name={c.name} note={`${formatCents(c.spent)} spent of ${formatCents(c.budget!)}`} amount={c.spent > c.budget! ? `${formatCents(c.spent - c.budget!)} over` : `${formatCents(c.budget! - c.spent)} left`} />
              ),
            )}
          </ul>
        </>
      )}
    </Panel>
  );
}

function Spark({ row }: { row: CategoryMonths }) {
  const top = Math.max(...row.months.map((m) => m.spend), 1);
  return (
    <span className="cm-spark" style={categoryTone(row.colorSlot)} aria-hidden="true">
      {row.months.map((m) => <i key={m.month} style={{ height: `${Math.max(6, (m.spend / top) * 100)}%` }} />)}
    </span>
  );
}
