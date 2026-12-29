import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarCheck, CalendarRange, Flag, Palmtree } from "lucide-react-native";
import { FIRE_DEFAULTS, fireNumber, realReturn, yearsToFire } from "@tally/core/fireMath";
import { timeliness } from "@tally/core/goalPath";
import { formatCents } from "@tally/core/money";
import { featuredReviewYear } from "@tally/core/yearReview";
import { CalmPage, Lead, More, Note, Notice, Panel, monthYear, shortDay, usePrivateCents } from "@/components/calm/ui";
import { Mark } from "@/components/calm/tone";
import { NotLoaded } from "@/components/ui/NotLoaded";
import { Skeleton } from "@/components/ui/Skeleton";
import { useGoalPath } from "@/lib/queries/calm";
import { useFireDefaults, useFireSettings } from "@/lib/queries/fire";
import { useForecast } from "@/lib/queries/forecast";
import { todayISO } from "@/lib/today";

const SOURCES = ["goal-path", "forecast", "fire"];

/** The new look's Plan tab, web's /plan: the answer from each planner, and the way into it. */
export default function PlanScreen() {
  const queryClient = useQueryClient();
  const money = usePrivateCents();
  const path = useGoalPath();
  const forecast = useForecast(60);
  const defaults = useFireDefaults();
  const settings = useFireSettings();
  const [refreshing, setRefreshing] = useState(false);
  const today = todayISO();
  const reviewYear = featuredReviewYear(today);
  const aim = path.data?.aim;
  const f = forecast.data;

  async function refresh() {
    setRefreshing(true);
    await Promise.all(SOURCES.map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
    setRefreshing(false);
  }

  const card = <Skeleton style={{ height: 150, borderRadius: 20 }} />;
  const failed = [path, forecast, defaults, settings].every((q) => q.isError && !q.data);

  return (
    <CalmPage title="Plan" refreshing={refreshing} onRefresh={refresh}>
      {reviewYear != null && <Notice href={`/year-in-review?year=${reviewYear}`} action="See it" icon={CalendarCheck}>{`Your ${reviewYear} in review is ready`}</Notice>}
      {failed ? (
        <NotLoaded onRetry={refresh} />
      ) : (
        <>
          {forecast.isPending ? card : (
            <Panel title="The next 60 days" lead={<Mark icon={CalendarRange} hue="blue" />}>
              {!f ? (
                <Note className="mt-2 mb-1">This didn’t load. Pull down to try again.</Note>
              ) : f.openingCash !== 0 || f.events.length > 0 ? (
                <>
                  <Lead>{formatCents(f.lowest.amount)}</Lead>
                  <Note className="mt-0.5 mb-1">is the lowest your cash gets, on {shortDay(f.lowest.date)}</Note>
                </>
              ) : (
                <Note className="mt-2 mb-1">Connect a checking account to see your cash day by day.</Note>
              )}
              <More href="/forecast">Forecast</More>
            </Panel>
          )}
          {path.isPending ? card : (
            <Panel title="Your goal" lead={<Mark icon={Flag} hue="violet" />}>
              {aim ? (
                <>
                  <Lead>{money(aim.goal.targetCents)}</Lead>
                  <Note className="mt-0.5 mb-1">
                    by {monthYear(aim.goal.deadline)}. {aim.p.status === "reached" ? "You’ve reached it." : aim.arrives ? `You’re heading for ${monthYear(aim.arrives)}, ${timeliness(aim.arrives, aim.goal.deadline)}.` : ""}
                  </Note>
                </>
              ) : (
                <Note className="mt-2 mb-1">{path.data ? "Pick an amount and a date to work towards." : "This didn’t load. Pull down to try again."}</Note>
              )}
              <More href="/goals">{aim || !path.data ? "Goal settings" : "Set your goal"}</More>
            </Panel>
          )}
          {defaults.isPending || settings.isPending ? card : (
            <Panel title="Early retirement" lead={<Mark icon={Palmtree} hue="amber" />}>
              <Retirement defaults={defaults.data} settings={settings.data} year={Number(today.slice(0, 4))} />
              <More href="/goals?view=retirement">Early retirement</More>
            </Panel>
          )}
        </>
      )}
    </CalmPage>
  );
}

/** The planner's own sums (components/goals/RetirementGoal.tsx), down to the year. */
function Retirement({ defaults: d, settings, year }: { defaults: ReturnType<typeof useFireDefaults>["data"]; settings: ReturnType<typeof useFireSettings>["data"]; year: number }) {
  if (!d || !settings) return <Note className="mt-2 mb-1">This didn’t load. Pull down to try again.</Note>;
  const s = settings.settings;
  const target = fireNumber(s?.annualExpensesOverride ?? d.defaultAnnualExpenses, s ? Number(s.swr) : FIRE_DEFAULTS.swr);
  const accounts = d.accounts ?? [];
  const invested = accounts.length > 0 ? accounts.filter((a) => !a.excluded).reduce((sum, a) => sum + a.value, 0) : d.investableNetWorth;
  if ((accounts.length === 0 && invested === 0) || target <= 0) return <Note className="mt-2 mb-1">Work out when your investments could cover your spending.</Note>;
  const { years, alreadyThere } = yearsToFire({
    currentValue: invested,
    monthlyContribution: s?.monthlyContributionOverride ?? d.defaultMonthlyContribution,
    annualReturnRate: realReturn(s ? Number(s.expectedReturn) : FIRE_DEFAULTS.expectedReturn, s?.inflation != null ? Number(s.inflation) : FIRE_DEFAULTS.inflation),
    targetValue: target,
  });
  if (!alreadyThere && years == null) return <Note className="mt-2 mb-1">Not at today’s saving. Try the numbers yourself.</Note>;
  return (
    <>
      <Lead>{alreadyThere ? "You could stop now" : String(year + Math.round(years!))}</Lead>
      <Note className="mt-0.5 mb-1">{alreadyThere ? "Your investments cover your usual spending." : "is when your investments could cover your usual spending"}</Note>
    </>
  );
}
