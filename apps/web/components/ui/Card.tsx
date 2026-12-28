import { type ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Card({ children, className, style, id }: { children: ReactNode; className?: string; style?: React.CSSProperties; /** An anchor other pages link to. */ id?: string }) {
  return (
    <div id={id} className={cn("bg-surface border border-border rounded-card shadow-raised", className)} style={style}>
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  action,
  meta,
  metaIsMoney,
}: {
  title: string;
  action?: ReactNode;
  meta?: string;
  /** Set when `meta` is a dollar figure, so the privacy toggle (components/PrivacyToggle.tsx) masks it — `.tabular` alone no longer triggers masking, since most `meta` usage (e.g. "Last 13 months") isn't money. */
  metaIsMoney?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-5 py-4 border-b border-border">
      <h2 className="ui-card-title m-0 text-xl font-semibold text-text">{title}</h2>
      <div className="flex flex-none items-center gap-3 whitespace-nowrap">
        {meta && <span className={cn("text-[13.5px] text-text-2 tabular", metaIsMoney && "money text-right")}>{meta}</span>}
        {action}
      </div>
    </div>
  );
}
