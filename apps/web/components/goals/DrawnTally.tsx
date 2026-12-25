"use client";

import { useEffect, useState } from "react";
import { TallyMarks } from "@/components/ui/TallyMarks";

/**
 * The five-stroke mark on a reached goal. It draws itself the first time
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
    <span className={draw ? "tally-draw flex-none" : "flex-none"}>
      <TallyMarks count={5} height={height} />
    </span>
  );
}
