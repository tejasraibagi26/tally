import { useColorScheme } from "nativewind";
import type { StoryGround } from "@tally/core/yearStory";
import { useCalmLook } from "@/lib/look";

/** `bar`: the status bar's text on this ground. */
export interface Ground { bg: string; fg: string; soft: string; accent: string; onAccent: string; deep: string; bar: "light" | "dark" }
export interface StoryTheme {
  grounds: Record<StoryGround, Ground>;
  /** Background and text of each category band. */
  bands: [string, string][];
  /** Font families for the answer and for the recap's figures. */
  big: string;
  figure: string;
}

// The same values as web's yearStory.css: change both together.
const POP: StoryTheme = {
  grounds: {
    grape: { bg: "#5B3BF5", fg: "#FFFFFF", soft: "#E6E0FF", accent: "#FFC53D", onAccent: "#1D1B2F", deep: "#4026C4", bar: "light" },
    marigold: { bg: "#FFC53D", fg: "#1D1B2F", soft: "#3F3212", accent: "#5B3BF5", onAccent: "#FFFFFF", deep: "#EFAE17", bar: "dark" },
    ink: { bg: "#1D1B2F", fg: "#FFF6E9", soft: "#C9C4DE", accent: "#FFC53D", onAccent: "#1D1B2F", deep: "#37335A", bar: "light" },
    cream: { bg: "#FFF6E9", fg: "#1D1B2F", soft: "#55516B", accent: "#5B3BF5", onAccent: "#FFFFFF", deep: "#EADCC3", bar: "dark" },
  },
  bands: [["#FFC53D", "#1D1B2F"], ["#B9ABFF", "#1D1B2F"], ["#FFF6E9", "#1D1B2F"], ["#5B3BF5", "#FFFFFF"], ["#FFE1A0", "#1D1B2F"], ["#37335A", "#FFF6E9"]],
  big: "BricolageGrotesque_ExtraBold",
  figure: "BricolageGrotesque_Bold",
};
const CALM_LIGHT: StoryTheme = {
  grounds: {
    grape: { bg: "#6A45D1", fg: "#FFFFFF", soft: "#EDE6FD", accent: "#F2BD6B", onAccent: "#1E1238", deep: "#5634B8", bar: "light" },
    marigold: { bg: "#F1ECFC", fg: "#111111", soft: "#555555", accent: "#6A45D1", onAccent: "#FFFFFF", deep: "#DCD0F7", bar: "dark" },
    ink: { bg: "#FFFFFF", fg: "#111111", soft: "#555555", accent: "#6A45D1", onAccent: "#FFFFFF", deep: "#EBEBEB", bar: "dark" },
    cream: { bg: "#FFFFFF", fg: "#111111", soft: "#555555", accent: "#6A45D1", onAccent: "#FFFFFF", deep: "#E4E0EC", bar: "dark" },
  },
  bands: [["#6A45D1", "#FFFFFF"], ["#B9A2FF", "#1E1238"], ["#F2BD6B", "#1E1238"], ["#DCD0F7", "#1E1238"], ["#FBE6C4", "#1E1238"], ["#EBEBEB", "#111111"]],
  big: "Figtree_SemiBold",
  figure: "Figtree_SemiBold",
};
const CALM_DARK: StoryTheme = {
  grounds: {
    grape: { bg: "#6C4AD6", fg: "#FFFFFF", soft: "#EFE9FF", accent: "#F2BD6B", onAccent: "#1E1238", deep: "#5535B5", bar: "light" },
    marigold: { bg: "#30294A", fg: "#F3F1F5", soft: "#C3BEC9", accent: "#B9A2FF", onAccent: "#1E1238", deep: "#463C6B", bar: "light" },
    ink: { bg: "#201E25", fg: "#F3F1F5", soft: "#C3BEC9", accent: "#7C5BE6", onAccent: "#FFFFFF", deep: "#3A3643", bar: "light" },
    cream: { bg: "#0E0D10", fg: "#F3F1F5", soft: "#C3BEC9", accent: "#7C5BE6", onAccent: "#FFFFFF", deep: "#36333E", bar: "light" },
  },
  bands: [["#6C4AD6", "#FFFFFF"], ["#B9A2FF", "#1E1238"], ["#F2BD6B", "#1E1238"], ["#5F5085", "#FFFFFF"], ["#765A2C", "#FFFFFF"], ["#36333E", "#F3F1F5"]],
  big: "Figtree_SemiBold",
  figure: "Figtree_SemiBold",
};

/** The story's colours and typeface for the look that's on; the new look's follow light and dark too. */
export function useStoryTheme(): StoryTheme {
  const calm = useCalmLook();
  const { colorScheme } = useColorScheme();
  return calm ? (colorScheme === "dark" ? CALM_DARK : CALM_LIGHT) : POP;
}
