import Svg, { Rect, Circle } from "react-native-svg";
import { useThemeColors } from "@/theme/useThemeColors";

const DAY_COLS = [30, 40, 50, 60, 70, 80, 90];
const DAY_ROWS = [52, 64];
const HIGHLIGHTED_DAY = { cx: 60, cy: 64 };

/** A calendar with one day marked, for a month with nothing in it. Still, like web's. */
export function EmptyPeriodIllustration() {
  const colors = useThemeColors();
  return (
    <Svg width={112} height={90} viewBox="0 0 120 96">
      <Rect x={44} y={14} width={6} height={14} rx={3} fill={colors["border-strong"]} />
      <Rect x={70} y={14} width={6} height={14} rx={3} fill={colors["border-strong"]} />
      <Rect x={18} y={24} width={84} height={62} rx={12} fill={colors.surface} stroke={colors["border-strong"]} strokeWidth={2} />
      <Rect x={30} y={34} width={60} height={8} rx={4} fill={colors.brand} />
      {DAY_ROWS.flatMap((cy) =>
        DAY_COLS.filter((cx) => !(cx === HIGHLIGHTED_DAY.cx && cy === HIGHLIGHTED_DAY.cy)).map((cx) => (
          <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={2.2} fill={colors.border} />
        )),
      )}
      <Circle cx={HIGHLIGHTED_DAY.cx} cy={HIGHLIGHTED_DAY.cy} r={3.5} fill={colors.brand} />
    </Svg>
  );
}
