"use client";

import { useEffect, useState } from "react";
import { TALLY_STROKES } from "@/components/Logo";
import { cn } from "@/lib/cn";

/**
 * The brand mark on a reached goal, cropped to its ink like mobile's
 * DrawnTally, in the text colour of the card it sits on. It draws itself the first time
 * this browser sees that goal reached, then stays still; with reduced motion
 * it never moves (globals.css, .tally-draw).
 */
export function DrawnTally({ seenKey, height = 44 }: { seenKey: string; height?: number }) {
  const [draw, setDraw] = useState(false);
  useEffect(() => {
    const key = `tally.goalReached.${seenKey}`;
    try {
      if (localStorage.getItem(key)) return;
      localStorage.setItem(key, "1");
      setDraw(true);
    } catch {
      // Private browsing: no storage, no animation.
    }
  }, [seenKey]);
  return (
    <svg className={cn("flex-none text-text", draw && "tally-draw")} width={(height * 16.4) / 15} height={height} viewBox="3.6 4.3 16.4 15" fill="none" aria-hidden="true">
      {TALLY_STROKES.map((l, i) => (
        <line key={i} {...l} stroke={i === 4 ? "var(--mark-accent, currentColor)" : "currentColor"} strokeWidth={2.4} strokeLinecap="round" />
      ))}
    </svg>
  );
}
