import { ArrowDownLeft, CreditCard, Landmark, Receipt, type LucideIcon } from "lucide-react";
import type { ForecastEventKind } from "@tally/core/forecast";

/* Colour in the calm look says what something is: a category keeps its own
   colour and icon (CategoryAvatar), and these cover what isn't a category.
   Mobile's copy: components/calm/tone.tsx. */

export type Hue = "green" | "orange" | "blue" | "amber" | "pink" | "violet";
const SLOT: Record<Hue, number> = { green: 1, orange: 2, blue: 3, amber: 4, pink: 5, violet: 7 };

/** An icon on a soft circle of its colour, like a category's. */
export function Mark({ icon: Icon, hue, size = 32 }: { icon: LucideIcon; hue: Hue; size?: number }) {
  const color = `var(--series-${SLOT[hue]})`;
  return (
    <span aria-hidden="true" className="flex-none inline-flex items-center justify-center rounded-full" style={{ width: size, height: size, color, background: `color-mix(in srgb, ${color} var(--cat-tint, 15%), transparent)` }}>
      <Icon size={Math.round(size * 0.5)} strokeWidth={2} />
    </span>
  );
}

const EVENT: Record<ForecastEventKind, { icon: LucideIcon; hue: Hue }> = {
  income: { icon: ArrowDownLeft, hue: "green" },
  bill: { icon: Receipt, hue: "orange" },
  card: { icon: CreditCard, hue: "blue" },
  loan: { icon: Landmark, hue: "violet" },
};

export const EventMark = ({ kind }: { kind: ForecastEventKind }) => <Mark {...EVENT[kind]} />;

/** Sets --c, the category's colour, for the meters and bars inside. */
export const categoryTone = (colorSlot: number) => ({ "--c": `var(--series-${colorSlot})` }) as React.CSSProperties;
