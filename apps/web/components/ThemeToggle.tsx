"use client";

import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";
import { applyTheme, getStoredTheme, type Theme } from "@/lib/theme";

/** `variant="row"` is the SideNav footer form: a full-width nav-style "Appearance" row showing the current theme; clicking flips it. */
export function ThemeToggle({ variant = "icon" }: { variant?: "icon" | "row" }) {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const stored = getStoredTheme();
    const initial = stored ?? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    setTheme(initial);
    document.documentElement.setAttribute("data-theme", initial);
  }, []);

  function toggle() {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    applyTheme(next);
  }

  const isDark = theme === "dark";

  if (variant === "row") {
    return (
      <button
        onClick={toggle}
        aria-label={isDark ? "Appearance: dark. Switch to light" : "Appearance: light. Switch to dark"}
        className="w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-control text-[15px] text-text-2 hover:bg-sunken hover:text-text transition-colors"
      >
        <span className="flex items-center gap-2.5">
          {isDark ? <Moon size={17} strokeWidth={1.75} /> : <Sun size={17} strokeWidth={1.75} />}
          Appearance
        </span>
        <span className="text-[12.5px] text-text-3">{isDark ? "Dark" : "Light"}</span>
      </button>
    );
  }

  return (
    <button
      onClick={toggle}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className="flex-none w-9 h-9 rounded-full flex items-center justify-center text-text-2 hover:bg-sunken hover:text-text transition-colors"
    >
      {isDark ? <Moon size={18} strokeWidth={1.75} /> : <Sun size={18} strokeWidth={1.75} />}
    </button>
  );
}
