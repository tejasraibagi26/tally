import Link from "next/link";
import { ChevronLeft, ChevronRight, TriangleAlert, type LucideIcon } from "lucide-react";
import { formatCents } from "@tally/core/money";
import { cn } from "@/lib/cn";

/* Shared pieces of the calm look's own pages. Styles: app/calm.css, .cm-*. */

/** An amount "hide amounts" masks: net worth, income and what was saved, never spending (components/PrivacyToggle.tsx). */
export function Private({ cents, signed }: { cents: number; signed?: boolean }) {
  return (
    <span className="money money-fit tabular">
      <span>{formatCents(Math.round(cents), signed ? { signed: true } : undefined)}</span>
    </span>
  );
}

export function Panel({ title, action, icon, children, className }: { title: string; icon?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("cm-panel", className)}>
      <div className="cm-panel-head">
        {icon}
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** A list row that opens something: name and note on the left, the amount on the right. */
export function Row({ href, name, note, amount, unit, extra, icon }: { href: string; icon?: React.ReactNode; name: string; note?: React.ReactNode; amount?: React.ReactNode; unit?: string; extra?: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="cm-row">
        {icon}
        <span className="cm-who">
          <b>{name}</b>
          {note && <small>{note}</small>}
        </span>
        {extra}
        {amount != null && (
          <span className="cm-amt tabular">
            {amount}
            {unit && <small>{unit}</small>}
          </span>
        )}
        <ChevronRight size={18} aria-hidden="true" className="cm-chev" />
      </Link>
    </li>
  );
}

export function More({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="cm-more">
      {children} <ChevronRight size={16} aria-hidden="true" />
    </Link>
  );
}

export function Back({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="cm-back">
      <ChevronLeft size={18} aria-hidden="true" /> {children}
    </Link>
  );
}

/** The one line at the top of a page when something needs the user. */
export function Notice({ href, action, icon: Icon = TriangleAlert, children }: { href: string; action: string; icon?: LucideIcon; children: React.ReactNode }) {
  return (
    <Link href={href} className="cm-notice">
      <Icon size={18} aria-hidden="true" />
      <span>{children}</span>
      <b>{action}</b>
    </Link>
  );
}

export function Meter({ value, of }: { value: number; of: number }) {
  return (
    <span className={value > of ? "cm-meter over" : "cm-meter"} aria-hidden="true">
      <i style={{ width: `${of > 0 ? Math.min(100, (value / of) * 100) : value > 0 ? 100 : 0}%` }} />
    </span>
  );
}

export const utc = (date: string, o: Intl.DateTimeFormatOptions) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { ...o, timeZone: "UTC" });
export const monthYear = (date: string) => utc(date, { month: "long", year: "numeric" });
export const monthName = (date: string) => utc(date, { month: "long" });
export const shortMonth = (date: string) => utc(date, { month: "short" });
export const shortDay = (date: string) => utc(date, { weekday: "short", month: "short", day: "numeric" });
