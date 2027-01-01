import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { TallyMarks } from "@/components/ui/TallyMarks";
import { cn } from "@/lib/cn";

/* Overview's banners. */

/** "N to tally up": this month's unreviewed transactions, opening the review queue. */
export function TallyUpBanner({ count, className, style }: { count: number; className?: string; style?: React.CSSProperties }) {
  return (
    <Link
      href="/transactions?review=1&queue=1"
      style={style}
      className={cn("ui-tally-up flex flex-wrap items-center gap-3.5 rounded-card border bg-brand-subtle px-4 py-3.5 text-text hover:bg-brand-subtle", className)}
    >
      <span className="w-10 h-10 flex-none rounded-control bg-brand text-on-brand flex items-center justify-center" aria-hidden="true">
        <TallyMarks count={4} height={20} />
      </span>
      <span className="flex-1 min-w-[220px] flex flex-col">
        <span className="font-bold text-[16px] tabular">{count} to tally up</span>
        <span className="text-[13.5px] text-text-2">New transactions Tally isn&apos;t sure about. Takes about a minute.</span>
      </span>
      <span className="inline-flex items-center gap-1 text-[15px] font-bold text-brand">
        Start review <ChevronRight size={16} strokeWidth={2.5} aria-hidden="true" />
      </span>
    </Link>
  );
}

/** January: a banner into the year that just ended (featuredReviewYear in @tally/core/yearReview). */
export function YearReviewBanner({ year, className, style }: { year: number; className?: string; style?: React.CSSProperties }) {
  return (
    <Link
      href={`/year-in-review?year=${year}`}
      style={style}
      className={cn("flex flex-wrap items-center gap-3.5 rounded-card border bg-[var(--marigold,var(--warning-subtle))] px-4 py-3.5 text-[var(--ink-text,var(--text))]", className)}
    >
      <span className="w-10 h-10 flex-none rounded-control bg-surface text-text flex items-center justify-center font-display text-[13.5px]" aria-hidden="true">
        {String(year).slice(2)}
      </span>
      <span className="flex-1 min-w-[220px] flex flex-col">
        <span className="font-bold text-[16px]">Your {year} in review</span>
        <span className="text-[13.5px]">Where the money went, the months that stood out, and how far net worth moved.</span>
      </span>
      <span className="inline-flex items-center gap-1 text-[15px] font-bold">
        See your year <ChevronRight size={16} strokeWidth={2.5} aria-hidden="true" />
      </span>
    </Link>
  );
}
