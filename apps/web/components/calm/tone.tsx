import type { ForecastEventKind } from "@tally/core/forecast";
import type { SolidIconKey } from "@tally/core/solidIcons";
import { SolidIcon } from "@/components/ui/SolidIcon";

/* Colour in the calm look says what something is: a category keeps its own
   colour and icon (CategoryAvatar), and these cover what isn't a category.
   Mobile's copy: components/calm/tone.tsx. */

export type Hue = "green" | "orange" | "blue" | "amber" | "pink" | "violet";
const SLOT: Record<Hue, number> = { green: 1, orange: 2, blue: 3, amber: 4, pink: 5, violet: 7 };

/** An icon on a soft circle of its colour, like a category's. */
export function Mark({ icon, hue, size = 32 }: { icon: SolidIconKey; hue: Hue; size?: number }) {
  const color = `var(--series-${SLOT[hue]})`;
  return (
    <span aria-hidden="true" className="flex-none inline-flex items-center justify-center rounded-full" style={{ width: size, height: size, color: `color-mix(in srgb, ${color} var(--cat-ink, 100%), white)`, background: `color-mix(in srgb, ${color} var(--cat-tint, 15%), transparent)` }}>
      <SolidIcon name={icon} size={Math.round(size * 0.56)} />
    </span>
  );
}

const EVENT: Record<ForecastEventKind, { icon: SolidIconKey; hue: Hue }> = {
  income: { icon: "arrow-down-left", hue: "green" },
  bill: { icon: "receipt", hue: "orange" },
  card: { icon: "credit-card", hue: "blue" },
  loan: { icon: "landmark", hue: "violet" },
};

export const EventMark = ({ kind }: { kind: ForecastEventKind }) => <Mark {...EVENT[kind]} size={36} />;

/** Sets --c, the category's colour, for the meters and bars inside. */
export const categoryTone = (colorSlot: number) => ({ "--c": `var(--series-${colorSlot})` }) as React.CSSProperties;
