import type { StaticImageData } from "next/image";
import { cn } from "@/lib/cn";
import { ThemedShot } from "@/components/marketing/ThemedShot";
import forecastLight from "./shots/feature-forecast-light.webp";
import forecastDark from "./shots/feature-forecast-dark.webp";
import budgetsLight from "./shots/feature-budgets-light.webp";
import budgetsDark from "./shots/feature-budgets-dark.webp";
import goalLight from "./shots/feature-goal-light.webp";
import goalDark from "./shots/feature-goal-dark.webp";
import billsLight from "./shots/feature-bills-light.webp";
import billsDark from "./shots/feature-bills-dark.webp";
import investmentsLight from "./shots/feature-investments-light.webp";
import investmentsDark from "./shots/feature-investments-dark.webp";

interface Feature {
  title: string;
  body: string;
  alt: string;
  light: StaticImageData;
  dark: StaticImageData;
  /** Two columns wide, from md up. */
  wide?: boolean;
  /** In the taller first row on desktop, so the wide tile shows its whole chart line. */
  tall?: boolean;
  /** Left out on phones, to keep the page short. */
  desktopOnly?: boolean;
}

/**
 * What the app does, each shown by a real piece of it: cards captured from
 * the seeded demo account (the same household as HeroVisual, so the figures
 * agree) at phone width, where their text is large enough to read here.
 * Capture them on a transparent background, or the page shows as a dark strip
 * between two cards. Recapture them together with the hero.
 */
const FEATURES: Feature[] = [
  {
    title: "Know what's safe to spend",
    body: "What you can spend before payday once bills and card payments are covered, and where your balance goes next.",
    alt: "Safe to spend until payday, above a chart of the projected balance for the next 60 days",
    light: forecastLight,
    dark: forecastDark,
    wide: true,
    tall: true,
  },
  {
    title: "Know which budget will run out, and when",
    body: "Each budget is measured against the day of the month, not only its total.",
    alt: "A list of budgets, one marked as ahead of pace with the date it runs out",
    light: budgetsLight,
    dark: budgetsDark,
    tall: true,
  },
  {
    title: "Land on your year‑end number",
    body: "Set a net worth goal and see whether your pace gets you there.",
    alt: "A year-end net worth goal, on track, with its projected balance",
    light: goalLight,
    dark: goalDark,
  },
  {
    title: "See every bill before it lands",
    body: "Bills, card payments and paydays in order, with your balance after each one.",
    alt: "Upcoming bills and paydays with the balance after each",
    light: billsLight,
    dark: billsDark,
  },
  {
    title: "See what you own",
    body: "Holdings and allocation across every brokerage account.",
    alt: "Investment allocation by type, above a list of holdings",
    light: investmentsLight,
    dark: investmentsDark,
    desktopOnly: true,
  },
];

export function FeatureGrid() {
  return (
    <ul className="m-0 p-0 list-none grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {FEATURES.map((f) => (
        <li
          key={f.title}
          className={cn(
            "bg-surface border border-border rounded-panel overflow-hidden flex-col gap-5 pt-6 h-[380px]",
            f.tall ? "lg:h-[580px]" : "lg:h-[440px]",
            f.desktopOnly ? "hidden md:flex" : "flex",
            f.wide && "md:col-span-2",
          )}
        >
          <div className="px-6 flex flex-col gap-1.5">
            <h3 className="font-display text-[22px] leading-[1.2] text-balance text-text">{f.title}</h3>
            <p className="text-[15px] text-text-2 leading-relaxed max-w-lg">{f.body}</p>
          </div>
          {/* Runs off the bottom of the tile. No frame: the cards in the shot bring their own borders. */}
          <div className="flex-1 min-h-0 mx-6 overflow-hidden">
            <ThemedShot light={f.light} dark={f.dark} alt={f.alt} sizes={f.wide ? "(min-width: 768px) 660px, 90vw" : "(min-width: 768px) 320px, 90vw"} />
          </div>
        </li>
      ))}
    </ul>
  );
}
