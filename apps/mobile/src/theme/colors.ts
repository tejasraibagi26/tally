// Re-exports the same light/dark hex maps NativeWind's `dark:` variant uses
// (tailwind.config.js) for code that needs a raw color value rather than a
// className — chart series (react-native-gifted-charts takes hex strings,
// not classNames), SVG icon `stroke`/`fill`, and status-badge colors.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const tailwindConfig = require("../../tailwind.config.js") as {
  lightColors: Record<string, string>;
  darkColors: Record<string, string>;
};

export const lightColors = tailwindConfig.lightColors;
export const darkColors = tailwindConfig.darkColors;

export type ColorToken = keyof typeof lightColors;

export function colorsFor(scheme: "light" | "dark"): Record<string, string> {
  return scheme === "dark" ? darkColors : lightColors;
}

// RN has no color-mix()/opacity-modifier className the way web Tailwind
// does (bg-brand/20) -- this is the one place that's needed, so a small
// generic helper instead of a one-off per use site.
export function withAlpha(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** `hex` moved `amount` of the way to white. */
export function lighten(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const up = (c: number) => Math.round(c + (255 - c) * amount);
  return `rgb(${up(n >> 16)}, ${up((n >> 8) & 255)}, ${up(n & 255)})`;
}

/**
 * An icon and the soft circle behind it, from one colour. The new look's dark
 * theme takes a richer circle and a brighter icon: a faint tint of a warm
 * colour turns brown on near-black. Web: --cat-tint and --cat-ink.
 */
export function iconCircle(color: string, { dark, calm }: { dark: boolean; calm: boolean }) {
  if (dark && calm) return { icon: lighten(color, 0.3), circle: withAlpha(color, 0.36) };
  return { icon: color, circle: withAlpha(color, dark ? 0.22 : 0.15) };
}

// Row dividers use a softened border, not the full-opacity token (MOBILE_DESIGN.md
// §3.4: "separation comes from air first, a faint line second") -- needs a
// scheme-aware hex, not a hardcoded light rgba(), so it doesn't disappear
// (too faint) or over-darken against a dark surface.
export function hairline(colors: Record<string, string>): string {
  return withAlpha(colors.border!, 0.55);
}

/** DESIGN.md §7.1 -- fixed order, never cycled, never reused as a status color. */
export const chartSeries = {
  light: ["#1baf7a", "#eb6834", "#2a78d6", "#eda100", "#e87ba4", "#008300", "#4a3aa7", "#e34948"],
  dark: ["#23b07e", "#e0662f", "#4a93ea", "#d69a1a", "#dd6a93", "#3aa95a", "#9a90ee", "#ea7575"],
};
