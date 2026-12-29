import { useState } from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";
import { pathShape } from "@tally/core/goalPath";
import { Bleed } from "@/components/ui/Bleed";
import type { GoalPath } from "@/lib/queries/calm";
import { usePrivacy } from "@/lib/PrivacyContext";
import { useThemeColors } from "@/theme/useThemeColors";
import { useRF } from "@/theme/responsiveFont";
import { GUTTER, LABEL_MAX, monthYear, shortMonthYear } from "./ui";

const PLOT = 176;
const TOP = 34;
const PAD = GUTTER;

const compact = (cents: number) => {
  const d = cents / 100;
  return Math.abs(d) >= 1_000_000 ? `$${+(d / 1_000_000).toFixed(2)}M` : `$${Math.round(d / 1000)}k`;
};

/** The road so far and the road at today's pace, to the goal: web's PathChart, edge to edge in its card. */
export function PathChart({ path }: { path: GoalPath }) {
  const colors = useThemeColors();
  const rf = useRF();
  const { hidden } = usePrivacy();
  const [width, setWidth] = useState(0);
  const { aim, today, points } = path;
  if (!aim) return null;
  const { goal, p, arrives } = aim;
  const s = pathShape({ today, points, current: p.current, target: goal.targetCents, deadline: goal.deadline, arrives });
  if (!s) return null;
  const X = (x: number) => x * width;
  const Y = (y: number) => TOP + y * PLOT;
  const line = s.past.map((pt, i) => `${i ? "L" : "M"}${X(pt.x).toFixed(1)} ${Y(pt.y).toFixed(1)}`).join("");
  const money = (c: number) => (hidden ? "••••" : compact(c));
  const label = { position: "absolute", fontSize: rf(13), color: colors["text-3"] } as const;
  const ring = { fill: colors.surface, stroke: colors.brand, strokeWidth: 2 };

  return (
    <Bleed inset={PAD}>
      <View
        className="mt-3"
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        accessible
        accessibilityRole="image"
        accessibilityLabel={arrives ? `Your net worth over the past year, and the path ahead: your goal in ${monthYear(arrives)}, with a target date of ${monthYear(goal.deadline)}.` : "Your net worth over the past year, below your goal."}
      >
        <View style={{ height: TOP + PLOT + 8 }}>
          {width > 0 && (
            <>
              <Svg width={width} height={TOP + PLOT + 8}>
                <Line x1={0} x2={width} y1={Y(s.goalY)} y2={Y(s.goalY)} stroke={colors["border-strong"]} strokeWidth={1} />
                {s.dueX != null && <Line x1={X(s.dueX)} x2={X(s.dueX)} y1={TOP} y2={TOP + PLOT} stroke={colors["border-strong"]} strokeWidth={1} strokeDasharray="2 5" />}
                <Path d={line} stroke={colors.brand} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                {s.arriveX != null && <Path d={`M${X(s.today.x)} ${Y(s.today.y)}L${X(s.arriveX)} ${Y(s.goalY)}`} stroke={colors.brand} strokeWidth={2.5} strokeLinecap="round" strokeDasharray="1 7" fill="none" />}
                {s.stops.map((v) => <Circle key={v.value} cx={X(v.x)} cy={Y(v.y)} r={4.5} {...ring} />)}
                <Circle cx={X(s.today.x)} cy={Y(s.today.y)} r={5} fill={colors.brand} />
                {s.arriveX != null && s.arriveX < 1 && <Circle cx={X(s.arriveX)} cy={Y(s.goalY)} r={6.5} {...ring} />}
              </Svg>
              <Text maxFontSizeMultiplier={LABEL_MAX} className="font-ui" style={[label, { left: PAD, top: 4 }]}>Goal {money(goal.targetCents)}</Text>
              {s.dueX != null && <Text maxFontSizeMultiplier={LABEL_MAX} className="font-ui" style={[label, { right: Math.max(PAD, width - X(s.dueX)), top: 4 }]}>by {shortMonthYear(goal.deadline)}</Text>}
              {s.stops.map((v) =>
                v.x > 0.8 ? (
                  <Text maxFontSizeMultiplier={LABEL_MAX} key={v.value} className="font-ui" style={[label, { right: width - X(v.x) + 9, top: Y(v.y) - 20 }]}>{money(v.value)}</Text>
                ) : (
                  <Text maxFontSizeMultiplier={LABEL_MAX} key={v.value} className="font-ui" style={[label, { left: X(v.x) + 9, top: Y(v.y) + 3 }]}>{money(v.value)}</Text>
                ),
              )}
            </>
          )}
        </View>
        <View className="flex-row justify-between" style={{ paddingHorizontal: PAD }}>
          <Text maxFontSizeMultiplier={LABEL_MAX} className="font-ui text-text-3" style={{ fontSize: rf(13) }}>{shortMonthYear(s.from)}</Text>
          <Text maxFontSizeMultiplier={LABEL_MAX} className="font-ui text-text-3" style={{ fontSize: rf(13) }}>{shortMonthYear(s.end)}</Text>
          {width > 0 && s.today.x > 0.3 && s.today.x < 0.7 && (
            <Text maxFontSizeMultiplier={LABEL_MAX} className="font-ui-semibold text-text text-center" style={{ position: "absolute", left: X(s.today.x) - 40, width: 80, fontSize: rf(13) }}>Today</Text>
          )}
        </View>
      </View>
    </Bleed>
  );
}
