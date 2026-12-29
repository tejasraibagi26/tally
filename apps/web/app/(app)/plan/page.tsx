import { redirect } from "next/navigation";
import { requireUserId } from "@/lib/session";
import { calmLook } from "@/lib/lookServer";
import { goalPath } from "@/lib/goalPath";
import { forecastFor } from "@/lib/forecast";
import { fireInputs } from "@/lib/fire";
import { FIRE_DEFAULTS, fireNumber, realReturn, yearsToFire } from "@tally/core/fireMath";
import { timeliness } from "@tally/core/goalPath";
import { featuredReviewYear } from "@tally/core/yearReview";
import { formatCents } from "@tally/core/money";
import { CalendarRange, Flag, Palmtree } from "lucide-react";
import { Mark } from "@/components/calm/tone";
import { More, Panel, Private, monthYear, shortDay } from "@/components/calm/ui";

export const metadata = { title: "Plan · Tally" };

/** The calm look's Plan tab: the answer from each planner, and the way into it. Without it, this address is Forecast. */
export default async function PlanPage() {
  const userId = await requireUserId();
  if (!(await calmLook())) redirect("/forecast");
  const [{ today, aim }, forecast, fire] = await Promise.all([goalPath(userId), forecastFor(userId, 60), fireInputs(userId)]);

  // The planner's own sums (components/fire/FirePlanner.tsx).
  const s = fire.settings;
  const target = fireNumber(s?.annualExpensesOverride ?? fire.defaultAnnualExpenses, s?.swr ?? FIRE_DEFAULTS.swr);
  const { years, alreadyThere } = yearsToFire({
    currentValue: fire.investedToday,
    monthlyContribution: s?.monthlyContributionOverride ?? fire.defaultMonthlyContribution,
    annualReturnRate: realReturn(s?.expectedReturn ?? FIRE_DEFAULTS.expectedReturn, s?.inflation ?? FIRE_DEFAULTS.inflation),
    targetValue: target,
  });
  const hasFire = fire.accounts.length > 0 && target > 0;
  const year = Number(today.slice(0, 4));
  const reviewYear = featuredReviewYear(today);

  return (
    <div className="ui-page cm">
      <h1 className="cm-title">Plan</h1>
      <div className="cm-cols three">
        <Panel title="The next 60 days" icon={<Mark icon={CalendarRange} hue="blue" />}>
          {forecast.openingCash !== 0 || forecast.events.length > 0 ? (
            <>
              <p className="cm-lead tabular">{formatCents(forecast.lowest.amount)}</p>
              <p className="cm-note">is the lowest your cash gets, on {shortDay(forecast.lowest.date)}</p>
            </>
          ) : (
            <p className="cm-note">Connect a checking account to see your cash day by day.</p>
          )}
          <More href="/forecast">Forecast</More>
        </Panel>
        <Panel title="Your goal" icon={<Mark icon={Flag} hue="violet" />}>
          {aim ? (
            <>
              <p className="cm-lead"><Private cents={aim.goal.targetCents} /></p>
              <p className="cm-note">
                by {monthYear(aim.goal.deadline)}. {aim.p.status === "reached" ? "You've reached it." : aim.arrives ? `You're heading for ${monthYear(aim.arrives)}, ${timeliness(aim.arrives, aim.goal.deadline)}.` : ""}
              </p>
            </>
          ) : (
            <p className="cm-note">Pick an amount and a date to work towards.</p>
          )}
          <More href="/goals">{aim ? "Goal settings" : "Set your goal"}</More>
        </Panel>
        <Panel title="Early retirement" icon={<Mark icon={Palmtree} hue="amber" />}>
          {hasFire && (alreadyThere || years != null) ? (
            <>
              <p className="cm-lead tabular">{alreadyThere ? "You could stop now" : year + Math.round(years!)}</p>
              <p className="cm-note">{alreadyThere ? "Your investments cover your usual spending." : "is when your investments could cover your usual spending"}</p>
            </>
          ) : (
            <p className="cm-note">{hasFire ? "Not at today's saving. Try the numbers yourself." : "Work out when your investments could cover your spending."}</p>
          )}
          <More href="/goals?view=retirement">Early retirement</More>
        </Panel>
      </div>
      {reviewYear != null && <ul className="cm-list mt-8"><li><More href={`/year-in-review?year=${reviewYear}`}>Your {reviewYear} in review</More></li></ul>}
    </div>
  );
}
