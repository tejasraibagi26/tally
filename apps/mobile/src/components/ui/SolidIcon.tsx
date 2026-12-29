import type { ColorValue } from "react-native";
import Svg, { Path } from "react-native-svg";
import { SOLID_ICONS, type SolidIconKey } from "@tally/core/solidIcons";

/** A solid icon (the new look's). Decorative: name its meaning beside it. */
export function SolidIcon({ name, size, color }: { name: SolidIconKey; size: number; color: ColorValue }) {
  return (
    <Svg viewBox="0 0 256 256" width={size} height={size}>
      <Path d={SOLID_ICONS[name]} fill={color} />
    </Svg>
  );
}
