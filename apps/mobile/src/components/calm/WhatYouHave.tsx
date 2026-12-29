import { View } from "react-native";
import { CreditCard, Landmark, TrendingUp } from "lucide-react-native";
import { AccountsSummary } from "@/components/accounts/AccountsSummary";
import { NetWorthHero } from "@/components/overview/NetWorthHero";
import { Card } from "@/components/ui/Card";
import { useNetWorthTrend } from "@/lib/queries/overview";
import { Mark } from "./tone";
import { Headline, Panel, Row, usePrivateCents } from "./ui";

/** The top of Accounts in the new look: net worth and its year, since its home is about the goal, then the pages that look closer. */
export function WhatYouHave({ net, assets, liabilities, onScrub }: { net: number; assets: number; liabilities: number; onScrub: (on: boolean) => void }) {
  const money = usePrivateCents();
  const trend = useNetWorthTrend();
  const points = trend.data?.points ?? [];
  return (
    <>
      <Headline label="What you have">{money(net)}</Headline>
      {points.length > 1 && (
        <Card className="p-4">
          <NetWorthHero variant="card" netCents={net} points={points} loading={false} onScrubChange={onScrub} />
        </Card>
      )}
      <AccountsSummary net={net} assets={assets} liabilities={liabilities} calm />
      <Panel title="Look closer">
        <View>
          <Row first lead={<Mark icon={TrendingUp} hue="green" />} href="/investments" name="Investments" note="What you hold and how it’s doing" />
          <Row lead={<Mark icon={CreditCard} hue="blue" />} href="/cards" name="Credit cards" note="Balances, limits and due dates" />
          <Row lead={<Mark icon={Landmark} hue="violet" />} href="/loans" name="Loans" note="What’s left and when it’s paid off" />
        </View>
      </Panel>
    </>
  );
}
