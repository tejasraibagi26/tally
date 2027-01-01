import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { defaultDeadline, leadsWithNextGoal, monthlyNeed } from "@tally/core/goalMath";
import { arrivalDate, dateMove } from "@tally/core/goalPath";
import { monthsSaved, paceBasis, stopsOnTheWay, waysToBeOnTime } from "@tally/core/homeView";
import { plannedSaving } from "@tally/core/spendingRoom";
import { formatCents } from "@tally/core/money";
import { goalPath, type GoalPath } from "@/lib/goalPath";
import { suggestedGoal } from "@/lib/goals";
import { categoryMonths } from "@/lib/spendingRoom";
import { GoalForm } from "@/components/goals/GoalForm";
import { GoalHowItWorks } from "@/components/goals/GoalHowItWorks";
import { GoalCard } from "./GoalCard";
import { Fact, Panel, Private, monthYear, shortMonth, utc } from "./ui";

/**
 * The goal's own page in the calm look: the card from Home, then what's
 * behind it. `by` and `to` fill the form in with one of the ways to be on
 * time; nothing changes until it's saved.
 */
export async function GoalPlan({ userId, by, to }: { userId: string; by?: string; to?: number }) {
  // Budgets first, as on Home.
  const rows = await categoryMonths(userId);
  const path = await goalPath(userId);
  const { aim, summary, move, months, today } = path;

  if (!aim || !summary) {
    const suggested = await suggestedGoal(userId);
    return (
      <div className="ui-page cm">
        <Head title="Your goal" note="Pick a net worth to reach, and when you want to get there." />
        <Panel title="Set your goal"><div className="cm-form"><GoalForm defaultDeadline={defaultDeadline(today)} suggestedCents={suggested?.targetCents} /></div></Panel>
      </div>
    );
  }

  const { goal, p, arrives } = aim;
  const current = summary.goal;
  // Once this year's is done, the page is about the next one.
  const onNext = goal.id !== current.id;
  const open = p.status !== "reached" && p.status !== "ended";
  const { next, nextYear, suggestedNextCents } = summary;
  const showNext = nextYear != null && (next != null || summary.projection.status === "reached" || summary.projection.status === "ended" || leadsWithNextGoal(current.deadline, today));
  const planned = plannedSaving(rows);
  const withPlan = open && planned > 0 ? arrivalDate(today, p.current, goal.targetCents, (p.pace ?? 0) + planned) : null;
  const sooner = withPlan && arrives ? dateMove(arrives, withPlan) : null;
  const need = monthlyNeed(p);
  const top = Math.max(p.pace ?? 0, need ?? 0, 1) * 1.08;
  const rest = p.pace != null && p.saving != null ? p.pace - p.saving : null;
  const saved = monthsSaved(months);
  const stops = stopsOnTheWay(today, p);

  return (
    <div className="ui-page cm">
      <Head title="Your goal" note={<span><Private cents={goal.targetCents} /> by {utc(goal.deadline, { month: "short", year: "numeric" })}</span>}>
        <a href={onNext ? "#next" : "#target"} className="cm-btn">Change goal</a>
      </Head>
      <GoalCard path={path} title="Where you are">
        {open && move && <Fact label="Compared with a month ago">{move.span} {move.later ? "later" : "sooner"}</Fact>}
        {withPlan && (!arrives || withPlan < arrives) && <Fact label="With next month's budgets"><span className="cm-gain">{monthYear(withPlan)}{sooner && `, ${sooner.span} sooner`}</span></Fact>}
      </GoalCard>

      {open && (
        <div className="cm-pair">
          <Panel title="Each month">
            {p.pace == null ? (
              <p className="cm-note">Tally needs about a month of history to work out what you add.</p>
            ) : (
              <>
                <p className="cm-note">Your average {paceBasis(path.points, today)}.</p>
                <div className="cm-cmp">
                  <p><span>{p.pace < 0 ? "You lose" : "You add"}</span><b><Private cents={Math.abs(p.pace)} /></b></p>
                  <span className="cm-meter tall" aria-hidden="true"><i style={{ width: `${Math.max(0, p.pace / top) * 100}%` }} /></span>
                  {need != null && (
                    <>
                      <p><span>You need</span><b><Private cents={need} /></b></p>
                      <span className="cm-meter tall" aria-hidden="true"><i className="grey" style={{ width: `${(need / top) * 100}%` }} /></span>
                    </>
                  )}
                </div>
                {p.saving != null && rest != null && (
                  <>
                    <h3>{p.pace < 0 ? "What that's made of" : "What you add is made of"}</h3>
                    <dl className="cm-dl">
                      <Fact label={p.saving < 0 ? "Spent beyond what came in" : "Money you save"}><Private cents={p.saving} signed={p.saving < 0} /></Fact>
                      <Fact label={rest < 0 ? "Investments falling or debt growing" : "Investments growing and debt paid down"}><Private cents={rest} signed={rest < 0} /></Fact>
                    </dl>
                  </>
                )}
              </>
            )}
          </Panel>
          <OnTime path={path} onNext={onNext} />
          <Panel title="What you saved">
            {saved.length > 0 ? <Saved months={saved} /> : <p className="cm-note">Each full month shows up here.</p>}
          </Panel>
          <Panel title="On the way">
            {stops.length > 0 ? (
              <dl className="cm-dl first">{stops.map((s) => <Fact key={s.cents} label={<Private cents={s.cents} />}>{monthYear(s.date)}</Fact>)}</dl>
            ) : (
              <p className="cm-note">Dates show up here once today&apos;s pace leads to your goal.</p>
            )}
          </Panel>
        </div>
      )}

      {showNext && (
        <Panel title={`Your ${nextYear} goal`} id="next">
          <div className="cm-form"><GoalForm key={onNext ? to : undefined} targetCents={(onNext ? to : undefined) ?? next?.targetCents} defaultDeadline={`${nextYear}-12-31`} nextYear={nextYear} suggestedCents={next ? null : suggestedNextCents} /></div>
        </Panel>
      )}
      <Panel title={onNext ? `Your ${current.deadline.slice(0, 4)} goal` : "Change your goal"} id="target">
        <div className="cm-form"><GoalForm key={onNext ? undefined : `${by}:${to}`} targetCents={(onNext ? undefined : to) ?? current.targetCents} deadline={(onNext ? undefined : by) ?? current.deadline} defaultDeadline={defaultDeadline(today)} /></div>
      </Panel>
    </div>
  );
}

function Head({ title, note, children }: { title: string; note: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="cm-head">
      <div>
        <h1 className="cm-title">{title}</h1>
        <p className="cm-when">{note}</p>
      </div>
      <div><GoalHowItWorks />{children}</div>
    </div>
  );
}

function OnTime({ path, onNext }: { path: GoalPath; onNext: boolean }) {
  const { goal, p, arrives } = path.aim!;
  const ways = waysToBeOnTime(p, arrives, goal.deadline);
  if (!ways) return <Panel title="To be on time"><p className="cm-note">{p.status === "on_track" ? "You're on track. Keep going as you are." : "Ways to get there sooner show up once Tally knows your pace."}</p></Panel>;
  const form = onNext ? "#next" : "#target";
  return (
    <Panel title="To be on time">
      <p className="cm-note">Any one of these closes the gap.</p>
      <ul className="cm-list">
        <Way href="/overview#save" note="See where it could come from">Save <Private cents={ways.more} /> {ways.per}</Way>
        {/* Next year's goal always runs to Dec 31, so there's no date to move. */}
        {ways.date && !onNext && <Way href={`/goals?by=${ways.date}${form}`} note={ways.later}>Move the date to {monthYear(ways.date)}</Way>}
        {ways.target != null && <Way href={`/goals?to=${ways.target}${form}`} note={<><Private cents={ways.lessBy} /> less</>}>Lower the goal to <Private cents={ways.target} /></Way>}
      </ul>
    </Panel>
  );
}

function Way({ href, note, children }: { href: string; note: React.ReactNode; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="cm-row">
        <span className="cm-who"><b>{children}</b><small>{note}</small></span>
        <ChevronRight size={18} aria-hidden="true" className="cm-chev" />
      </Link>
    </li>
  );
}

function Saved({ months }: { months: GoalPath["months"] }) {
  const top = Math.max(...months.map((m) => Math.abs(m.saved)), 1);
  return (
    <ol className="cm-saved">
      {months.map((m) => (
        <li key={m.month}>
          <b className="money money-fit tabular"><span>{formatCents(Math.round(m.saved / 100) * 100).replace(/\.00$/, "")}</span></b>
          <i className={m.saved < 0 ? "under" : undefined} style={{ height: `${Math.max(2, (Math.abs(m.saved) / top) * 130)}px` }} aria-hidden="true" />
          <small>{shortMonth(m.month)}</small>
        </li>
      ))}
    </ol>
  );
}
