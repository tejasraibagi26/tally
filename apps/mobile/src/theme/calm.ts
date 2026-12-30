import { vars } from "nativewind";
import { buildVars, popDarkColors, popLightColors } from "@/theme/pop";

/**
 * The new look's palette (apps/web/app/calm.css): white and airy in light,
 * near-black and warm in dark, one violet accent. Both themes put the same
 * outlined cards on the same grid; dark also lifts them off the page. Dark
 * splits the violet: `brand-fill`, deep, is what you press or fill, and
 * `brand`, lilac, is links and chart lines. `on-tone` is text on a pale
 * status colour. `chart-2` is the second colour in a chart, beside brand.
 */
export const calmLightColors: Record<string, string> = {
  ...popLightColors,
  canvas: "#FFFFFF",
  surface: "#FFFFFF",
  "surface-2": "#FAFAFA",
  sunken: "#F5F5F5",
  border: "#EBEBEB",
  "border-strong": "#858585",
  text: "#111111",
  "text-2": "#555555",
  "text-3": "#666666",
  brand: "#6A45D1",
  "brand-hover": "#5634B8",
  "brand-subtle": "#F1ECFC",
  "brand-border": "#CDBDF3",
  "on-brand": "#FFFFFF",
  "brand-fill": "#6A45D1",
  "on-tone": "#FFFFFF",
  positive: "#1B7045",
  negative: "#B23A2E",
  warning: "#7A5200",
  info: "#2466C6",
  "positive-subtle": "#EDF6F0",
  "negative-subtle": "#FBEDEB",
  "warning-subtle": "#FBF3E0",
  "info-subtle": "#EAF1FB",
  raised: "#FFFFFF",
  "raised-hover": "#F5F5F5",
  ink: "#DADADA",
  "field-line": "#858585",
  marigold: "#6A45D1",
  "on-marigold": "#FFFFFF",
  "marigold-accent": "#6A45D1",
  "loader-bg": "#6A45D1",
  "hero-bg": "#FFFFFF",
  "hero-text": "#111111",
  "hero-text-2": "#666666",
  "hero-positive": "#1B7045",
  "hero-negative": "#B23A2E",
  "chart-2": "#E3A03C",
};

export const calmDarkColors: Record<string, string> = {
  ...popDarkColors,
  canvas: "#0E0D10",
  surface: "#201E25",
  "surface-2": "#29272F",
  sunken: "#141317",
  border: "#36333E",
  "border-strong": "#7F7989",
  text: "#F3F1F5",
  "text-2": "#C3BEC9",
  "text-3": "#B4AFBC",
  brand: "#B9A2FF",
  "brand-hover": "#CBBAFF",
  "brand-subtle": "#30294A",
  "brand-border": "#5F5085",
  "on-brand": "#FFFFFF",
  "brand-fill": "#7C5BE6",
  "on-tone": "#1E1238",
  positive: "#86D9AA",
  negative: "#F7A698",
  warning: "#F2BD6B",
  info: "#8DB8F5",
  "positive-subtle": "#1C3327",
  "negative-subtle": "#3A2421",
  "warning-subtle": "#372C18",
  "info-subtle": "#1C2B47",
  raised: "#2A2830",
  "raised-hover": "#33303B",
  ink: "#3A3643",
  "field-line": "#7F7989",
  marigold: "#F2BD6B",
  "on-marigold": "#1E1238",
  "marigold-accent": "#B9A2FF",
  "loader-bg": "#30294A",
  "loader-ink": "#B9A2FF",
  "loader-accent": "#F2BD6B",
  "hero-bg": "#201E25",
  "hero-text": "#F3F1F5",
  "hero-text-2": "#B4AFBC",
  "hero-positive": "#86D9AA",
  "hero-negative": "#F7A698",
  "chart-2": "#F2BD6B",
};

function calmBuild(colors: Record<string, string>, edge: string) {
  return {
    ...buildVars(colors),
    // Figtree throughout: numbers and headings are the text face, a step heavier.
    "--font-display": "Figtree_SemiBold",
    "--font-num": "Figtree",
    "--font-num-semibold": "Figtree_SemiBold",
    "--font-num-bold": "Figtree_SemiBold",
    "--font-ui-semibold": "Figtree_SemiBold",
    "--radius-control": "14px",
    "--radius-card": "20px",
    // border-card border-ink is the card edge.
    "--border-card": "1px",
    "--color-ink": edge,
  };
}

export const calmVars = {
  light: vars(calmBuild(calmLightColors, "#EBEBEB")),
  dark: vars(calmBuild(calmDarkColors, "#3A3643")),
};
