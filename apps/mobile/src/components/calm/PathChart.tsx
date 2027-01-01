import { useState } from "react";
import { Text, View } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";
import { pathShape } from "@tally/core/goalPath";
import { Bleed } from "@/components/ui/Bleed";
import type { GoalPath } from "@/lib/queries/calm";
import { useThemeColors } from "@/theme/useThemeColors";
import { useRF } from "@/theme/responsiveFont";
import { GUTTER, LABEL_MAX, monthYear, shortMonthYear, usePrivateCents } from "./ui";

const PLOT = 176;
const TOP = 34;
const PAD = GUTTER;

/** The road so far and the road at today's pace, to the goal: web's PathChart, edge to edge in its card. */
export function PathChart({ path }: { path: GoalPath }) {
  const colors = useThemeColors();
  const rf = useRF();
  const money = usePrivateCents();
  const [width, setWidth] = useState(0);
  const { aim, today, points } = path;
  if (!aim) return null;
  const { goal, p, arrives } = aim;
  const s = pathShape({ today, points, current: p.current, target: goal.targetCents, deadline: goal.deadline, arrives });
  if (!s) return null;
  const X = (x: number) => x * width;
  const Y = (y: number) => TOP + y * PLOT;
  const line = s.past.map((pt, i) => `${i ? "L" : "M"}${X(pt.x).toFixed(1)} ${Y(pt.y).toFixed(1)}`).join("");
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
                <Path d={`${line}V${TOP + PLOT}H0Z`} fill={colors.brand} fillOpacity={0.09} />
                <Line x1={0} x2={width} y1={Y(s.goalY)} y2={Y(s.goalY)} stroke={colors["text-3"]} strokeWidth={1} strokeDasharray="3 4" />
                <Path d={line} stroke={colors.brand} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                {s.arriveX != null && <Path d={`M${X(s.today.x)} ${Y(s.today.y)}L${X(s.arriveX)} ${Y(s.goalY)}`} stroke={colors.brand} strokeWidth={2.5} strokeLinecap="round" strokeDasharray="1 7" fill="none" />}
                <Circle cx={X(s.today.x)} cy={Y(s.today.y)} r={6} fill={colors.brand} stroke={colors.surface} strokeWidth={2} />
              </Svg>
              <Text maxFontSizeMultiplier={LABEL_MAX} className="font-ui text-text-3" style={{ position: "absolute", left: PAD, top: 6, fontSize: rf(14) }}>Goal {money(goal.targetCents)}</Text>
            </>
          )}
        </View>
        <View className="flex-row justify-between" style={{ paddingHorizontal: PAD }}>
          <Text maxFontSizeMultiplier={LABEL_MAX} className="font-ui text-text-3" style={{ fontSize: rf(13) }}>{shortMonthYear(s.from)}</Text>
          <Text maxFontSizeMultiplier={LABEL_MAX} className="font-ui text-text-3" style={{ fontSize: rf(13) }}>{shortMonthYear(s.end)}</Text>
          {width > 0 && s.today.x > 0.3 && s.today.x < 0.7 && (
            <Text maxFontSizeMultiplier={LABEL_MAX} className="font-ui text-text-3 text-center" style={{ position: "absolute", left: X(s.today.x) - 40, width: 80, fontSize: rf(13) }}>Today</Text>
          )}
        </View>
      </View>
    </Bleed>
  );
}
