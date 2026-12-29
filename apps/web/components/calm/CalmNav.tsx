"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { ArrowLeftRight, CalendarRange, Flag, Landmark, type LucideIcon } from "lucide-react";
import type { SolidIconKey } from "@tally/core/solidIcons";
import { SolidIcon } from "@/components/ui/SolidIcon";
import type { NavCounts } from "@/components/nav/SideNav";
import { cn } from "@/lib/cn";

/** The calm look's four sections. Every page of the app sits in one of them. */
const SECTIONS: { href: string; label: string; icon: LucideIcon; solid: SolidIconKey; pages: { href: string; label: string }[]; seasonal?: string }[] = [
  { href: "/overview", label: "Goal", icon: Flag, solid: "flag", pages: [] },
  {
    href: "/spending",
    label: "Spending",
    icon: ArrowLeftRight,
    solid: "arrow-left-right",
    pages: [
      { href: "/transactions", label: "Transactions" },
      { href: "/budgets", label: "Budgets" },
      { href: "/subscriptions", label: "Bills" },
      { href: "/tags", label: "Tags" },
      { href: "/rules", label: "Rules" },
    ],
  },
  {
    href: "/accounts",
    label: "Accounts",
    icon: Landmark,
    solid: "landmark",
    pages: [
      { href: "/investments", label: "Investments" },
      { href: "/cards", label: "Credit cards" },
      { href: "/loans", label: "Loans" },
    ],
  },
  {
    href: "/plan",
    label: "Plan",
    icon: CalendarRange,
    solid: "calendar",
    pages: [
      { href: "/forecast", label: "Forecast" },
      { href: "/goals", label: "Goal settings" },
      { href: "/goals?view=retirement", label: "Early retirement" },
    ],
    // January only, so it isn't a page listed here: the sidebar has its
    // sticker (SideNav), a phone its place in the strip (CalmPages).
    seasonal: "/year-in-review",
  },
];

/** Solid for the section you're in, outlined for the rest. */
function NavIcon({ section, on, size }: { section: (typeof SECTIONS)[number]; on: boolean; size: number }) {
  return on ? <SolidIcon name={section.solid} size={size} /> : <section.icon size={size} strokeWidth={1.75} aria-hidden="true" />;
}

/** The page being looked at and the section it's in; neither on Settings. */
function usePlace() {
  const pathname = usePathname() ?? "";
  const retirement = useSearchParams()?.get("view") === "retirement";
  const isAt = (href: string) => (href.startsWith("/goals") ? pathname.startsWith("/goals") && href.includes("retirement") === retirement : pathname === href || pathname.startsWith(`${href}/`));
  const section = SECTIONS.find((s) => isAt(s.href) || s.pages.some((p) => isAt(p.href)) || (s.seasonal != null && isAt(s.seasonal)));
  return { isAt, section };
}

function Alert({ counts }: { counts: NavCounts }) {
  const a = counts.accountsAttention;
  if (!a?.count) return null;
  return <span className="cm-alert" aria-label={`Needs you: ${a.names.join(", ")}`} title={`Needs you: ${a.names.join(", ")}`}>{a.count}</span>;
}

/** The sidebar's links: the four sections, with their pages under them. */
export function CalmNavList({ counts }: { counts: NavCounts }) {
  const { isAt, section } = usePlace();
  return (
    <div className="cm-nav">
      {SECTIONS.map((s) => (
        <div key={s.href}>
          <Link href={s.href} className="main" aria-current={isAt(s.href) ? "page" : undefined}>
            <NavIcon section={s} on={section === s} size={18} /> {s.label}
            {s.href === "/accounts" && <Alert counts={counts} />}
          </Link>
          {s.pages.map((p) => (
            <Link key={p.href} href={p.href} aria-current={isAt(p.href) ? "page" : undefined}>{p.label}</Link>
          ))}
        </div>
      ))}
    </div>
  );
}

/** The phone's four tabs. */
export function CalmTabs({ counts }: { counts: NavCounts }) {
  const { section } = usePlace();
  return (
    <nav className="cm-tabs" aria-label="Main">
      {SECTIONS.map((s) => (
        <Link key={s.href} href={s.href} className={cn(section === s && "in")} aria-current={section === s ? "true" : undefined}>
          <NavIcon section={s} on={section === s} size={22} />
          {s.label}
          {s.href === "/accounts" && <Alert counts={counts} />}
        </Link>
      ))}
    </nav>
  );
}

/** On a phone, the pages of the section being looked at, in a row along the top. `reviewYear` is January's year in review (featuredReviewYear). */
export function CalmPages({ reviewYear }: { reviewYear: number | null }) {
  const { isAt, section } = usePlace();
  const strip = useRef<HTMLElement>(null);
  const pathname = usePathname();
  useEffect(() => {
    const on = strip.current?.querySelector<HTMLElement>("[aria-current]");
    if (on && strip.current) strip.current.scrollLeft = on.offsetLeft - 20;
  }, [pathname]);
  if (!section?.pages.length) return null;
  const pages = [{ href: section.href, label: "Summary" }, ...section.pages];
  if (section.seasonal && reviewYear != null) pages.push({ href: section.seasonal, label: `${reviewYear} in review` });
  return (
    <nav ref={strip} className="cm-strip" aria-label={section.label}>
      {pages.map((p) => (
        <Link key={p.href} href={p.href} aria-current={isAt(p.href) ? "page" : undefined}>{p.label}</Link>
      ))}
    </nav>
  );
}
