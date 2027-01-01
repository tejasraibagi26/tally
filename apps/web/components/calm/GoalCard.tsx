import Link from "next/link";
import { paceAnswer, paceBasis, waysToBeOnTime } from "@tally/core/homeView";
import type { GoalPath } from "@/lib/goalPath";
import { GoalReached } from "@/components/goals/GoalReached";
import { PathChart } from "./PathChart";
import { Fact, Panel, Private, monthYear } from "./ui";

const TONE = { good: "cm-gain", late: "cm-late", none: undefined };

/**
 * The goal as a label and a figure each: what's left, when it's wanted, when
 * today's pace gets there, and what it takes to be on time. On Home, and at
 * the top of its own page, which adds the rows passed as `children`.
 */
export function GoalCard({ path, title, action, children }: { path: GoalPath; title: string; action?: React.ReactNode; children?: React.ReactNode }) {
  const { aim, summary, today } = path;
  if (!aim || !summary) {
    return (
      <Panel title="Where do you want to get to?">
        <p className="cm-note">Pick an amount and a date. Tally works out when you&apos;ll get there, and what would get you there sooner.</p>
        <Link href="/goals" className="cm-primary">Set your goal</Link>
      </Panel>
    );
  }
  const { goal, p, arrives } = aim;
  if (p.status === "reached") {
    return (
      <Panel title={title} action={action}>
        <div className="cm-reached"><GoalReached summary={summary} today={today} /></div>
      </Panel>
    );
  }
  const pace = paceAnswer(p, arrives);
  const ways = waysToBeOnTime(p, arrives, goal.deadline);
  const ended = p.status === "ended";

  return (
    <Panel title={title} action={action}>
      <div className="cm-split">
        <div>
          <span className="cm-lab">{ended ? "You were short by" : "Left to go"}</span>
          <strong className="cm-fig"><Private cents={p.gap} /></strong>
          <span className="cm-meter tall" aria-hidden="true"><i style={{ width: `${Math.min(100, Math.max(0, (p.current / p.target) * 100))}%` }} /></span>
          <div className="cm-ends">
            <span><small>Net worth today</small><Private cents={p.current} /></span>
            <span><small>Your goal</small><Private cents={p.target} /></span>
          </div>
          <dl className="cm-dl">
            <Fact label={ended ? "You wanted it by" : "You want it by"}>{monthYear(goal.deadline)}</Fact>
            {pace && <Fact label="At today's pace" note={p.pace != null && <><Private cents={p.pace} signed={p.pace < 0} /> a month, your average {paceBasis(path.points, today)}</>}><span className={TONE[pace.tone]}>{pace.text}</span></Fact>}
            {ended ? (
              <Fact label="Next"><Link href="/goals#target">Pick a new date</Link></Fact>
            ) : ways ? (
              <Fact label="To be on time"><Private cents={ways.more} /> {ways.per}</Fact>
            ) : (
              p.status === "on_track" && <Fact label="To be on time">Keep going as you are</Fact>
            )}
            {children}
          </dl>
        </div>
        <PathChart path={path} />
      </div>
    </Panel>
  );
}
