import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { paceAnswer, paceBasis, waysToBeOnTime } from "@tally/core/homeView";
import { GoalReached } from "@/components/overview/GoalReached";
import { PillButton } from "@/components/ui/PillButton";
import type { GoalPath } from "@/lib/queries/calm";
import type { GoalSummary } from "@/lib/queries/goals";
import { useRouter } from "@/lib/useAppRouter";
import { useRF } from "@/theme/responsiveFont";
import { PathChart } from "./PathChart";
import { Fact, Headline, Label, Meter, Note, Panel, monthYear, usePrivateCents } from "./ui";

const TONE = { good: "text-positive", late: "text-warning", none: "text-text" } as const;

/**
 * The goal as a label and a figure each: what's left, when it's wanted, when
 * today's pace gets there, and what it takes to be on time. On Home, and at
 * the top of its own screen, which adds the rows passed as `children`.
 * Web's components/calm/GoalCard.tsx.
 */
export function GoalCard({ path, summary, title, action, children }: { path: GoalPath; summary?: GoalSummary; title: string; action?: ReactNode; children?: ReactNode }) {
  const router = useRouter();
  const rf = useRF();
  const money = usePrivateCents();
  const { aim } = path;
  if (!aim) {
    return (
      <Panel title="Where do you want to get to?">
        <Note className="mt-2 mb-4">Pick an amount and a date. Tally works out when you&apos;ll get there, and what would get you there sooner.</Note>
        <PillButton label="Set your goal" onPress={() => router.push("/goals")} />
      </Panel>
    );
  }
  const { goal, p, arrives } = aim;
  if (p.status === "reached") {
    return (
      <Panel title={title} action={action}>
        <View className="mt-4">{summary?.goal && summary.projection ? <GoalReached summary={summary} /> : <Note>You&apos;ve reached it.</Note>}</View>
      </Panel>
    );
  }
  const ended = p.status === "ended";
  const pace = paceAnswer(p, arrives);
  const ways = waysToBeOnTime(p, arrives, goal.deadline);

  return (
    <Panel title={title} action={action}>
      <View className="mt-2"><Headline label={ended ? "You were short by" : "Left to go"}>{money(p.gap)}</Headline></View>
      <View className="mt-2"><Meter parts={[p.current]} of={p.target} height={10} /></View>
      <View className="flex-row flex-wrap justify-between mt-2 mb-4" style={{ columnGap: 16, rowGap: 8 }}>
        {([["Net worth today", p.current], ["Your goal", p.target]] as const).map(([name, cents], i) => (
          <View key={name} className={i ? "items-end" : ""}>
            <Label>{name}</Label>
            <Text className="font-ui-semibold text-text" style={{ fontSize: rf(16), fontVariant: ["tabular-nums"] }}>{money(cents)}</Text>
          </View>
        ))}
      </View>
      <Fact label={ended ? "You wanted it by" : "You want it by"}>{monthYear(goal.deadline)}</Fact>
      {pace && <Fact label="At today’s pace" tone={TONE[pace.tone]} note={p.pace != null ? `${money(p.pace, p.pace < 0)} a month, your average ${paceBasis(path.points, path.today)}` : undefined}>{pace.text}</Fact>}
      {ended ? (
        <Fact label="Next">Set a new goal</Fact>
      ) : ways ? (
        <Fact label="To be on time">{`${money(ways.more)} ${ways.per}`}</Fact>
      ) : (
        p.status === "on_track" && <Fact label="To be on time">Keep going as you are</Fact>
      )}
      {children}
      <PathChart path={path} />
    </Panel>
  );
}
