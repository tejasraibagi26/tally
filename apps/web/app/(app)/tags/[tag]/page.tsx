import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUserId } from "@/lib/session";
import { tagSummaryFor } from "@/lib/tags";
import { formatCents, formatPercent } from "@tally/core/money";
import { Card, CardHeader } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { MerchantAvatar } from "@/components/transactions/MerchantAvatar";

/** The rest are behind the "See all" link. */
const MAX_TRANSACTIONS = 25;

function day(d: string, withYear = false): string {
  return new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: withYear ? "numeric" : undefined, timeZone: "UTC" });
}

/** One of the tag's figures: label over value, or on a phone a row with the value on the right. */
function Stat({ label, note, children }: { label: string; note?: string; children: React.ReactNode }) {
  return (
    <div className="p-5 flex items-baseline justify-between gap-6 sm:flex-col sm:items-start sm:justify-start sm:gap-2">
      <span className="ui-label text-text-3 flex-none">{label}</span>
      <span className="min-w-0 flex flex-col items-end text-right sm:items-start sm:text-left sm:gap-1">
        {children}
        {note && <span className="text-[13.5px] text-text-2">{note}</span>}
      </span>
    </div>
  );
}

/**
 * One tag added up (@tally/core/tagView): what it cost in all, per day,
 * day by day, by category and by transaction (biggest first), each row
 * opening that transaction.
 */
export default async function TagPage({ params }: { params: Promise<{ tag: string }> }) {
  const userId = await requireUserId();
  const tag = decodeURIComponent((await params).tag);
  const s = await tagSummaryFor(userId, tag);
  if (s.count === 0) notFound();

  const listHref = `/transactions?tag=${encodeURIComponent(tag)}`;
  const maxDay = Math.max(1, ...s.byDay.map((d) => d.total));
  // Every day in the span, so quiet days show as gaps in the chart (capped so a year-long tag stays readable).
  const span: string[] = [];
  if (s.firstDate && s.days <= 120) {
    for (let i = 0; i < s.days; i++) span.push(new Date(Date.parse(`${s.firstDate}T00:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10));
  }
  const byDay = new Map(s.byDay.map((d) => [d.date, d.total]));
  const bars = span.length > 0 ? span.map((d) => ({ date: d, total: byDay.get(d) ?? 0 })) : s.byDay;

  return (
    <div className="ui-page flex flex-col gap-6">
      <PageHeader
        title={tag}
        meta={[
          <Link key="all" href="/tags" className="text-brand">
            ← Tags
          </Link>,
          s.firstDate && s.lastDate ? (s.firstDate === s.lastDate ? day(s.firstDate, true) : `${day(s.firstDate)} – ${day(s.lastDate, true)}`) : null,
          `${s.count} transaction${s.count === 1 ? "" : "s"}`,
        ]}
        actions={
          <Link href={listHref} className="ui-btn ui-btn-secondary inline-flex items-center h-9 px-4 rounded-control border border-border-strong bg-surface text-[13.5px] font-medium text-text hover:bg-sunken">
            See transactions
          </Link>
        }
      />

      {/* One card, so the three read as one answer: side by side, or on a phone the total over two rows. */}
      <Card className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border">
        <div className="p-5 flex flex-col gap-2">
          <span className="ui-label text-text-3">Total</span>
          <span className="ui-figure font-display text-[36px] sm:text-[30px] leading-[36px] text-text tabular">{formatCents(s.spend)}</span>
          {s.income > 0 && <span className="text-[13.5px] text-text-2">{formatCents(s.income)} came back in</span>}
        </div>
        <Stat label="Per day" note={`over ${s.days} day${s.days === 1 ? "" : "s"}`}>
          <span className="ui-figure font-display text-[22px] sm:text-[30px] leading-7 sm:leading-[36px] text-text tabular">{s.perDay != null ? formatCents(s.perDay) : "—"}</span>
        </Stat>
        <Stat label="Biggest share" note={s.byCategory[0] && `${formatPercent(s.byCategory[0].share)} of it`}>
          {/* A name, not a figure: smaller, and it wraps rather than being cut. */}
          <span className="ui-figure font-display text-[18px] sm:text-[22px] leading-6 sm:leading-7 sm:pt-1 text-text text-balance">{s.byCategory[0]?.label ?? "—"}</span>
        </Stat>
      </Card>

      {bars.length > 1 && (
        <Card className="overflow-hidden">
          <CardHeader title="Day by day" />
          {/* Bars run edge to edge; the date labels stay padded. */}
          <div className="flex items-end gap-[2px] h-[160px] pt-4">
            {bars.map((b) => (
              <span key={b.date} title={`${day(b.date)}: ${formatCents(b.total)}`} className="flex-1 h-full flex items-end">
                <span className="w-full rounded-t-[4px]" style={{ height: b.total > 0 ? `${Math.max(3, (b.total / maxDay) * 100)}%` : "0", background: "var(--series-1)" }} />
              </span>
            ))}
          </div>
          <div className="flex justify-between px-4 py-2 border-t border-border text-[12px] text-text-3">
            <span>{day(bars[0]!.date)}</span>
            <span>{day(bars.at(-1)!.date)}</span>
          </div>
        </Card>
      )}

      <Card>
        <CardHeader title="By category" />
        <ul className="m-0 p-5 list-none flex flex-col gap-3.5">
          {s.byCategory.map((c, i) => (
            <li key={c.key} className="flex flex-col gap-1.5">
              <span className="flex justify-between gap-4 text-[13.5px]">
                <span className="text-text">{c.label}</span>
                <span className="text-text tabular whitespace-nowrap">
                  {formatCents(c.total)} <span className="text-text-3">· {formatPercent(c.share)}</span>
                </span>
              </span>
              <span className="ui-meter h-2 rounded-full bg-sunken overflow-hidden">
                <span className="block h-full rounded-full" style={{ width: `${c.share * 100}%`, background: `var(--series-${(i % 8) + 1})` }} />
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader title="By transaction" meta="Biggest first" />
        <ul className="m-0 p-0 list-none divide-y divide-border">
          {s.byTransaction.slice(0, MAX_TRANSACTIONS).map((t) => (
            <li key={t.id}>
              <Link href={`${listHref}&tx=${t.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-sunken transition-colors">
                <MerchantAvatar name={t.name} logoUrl={t.logoUrl} className="w-9 h-9 rounded-tile text-[13.5px]" />
                <span className="flex-1 min-w-0 flex flex-col">
                  <span className="text-[13.5px] font-medium text-text truncate">{t.name}</span>
                  <span className="text-[12px] text-text-3 truncate">
                    {day(t.date)} · {t.categoryLabel}
                  </span>
                </span>
                <span className={`text-[13.5px] tabular ${t.amount > 0 ? "text-positive" : "text-text"}`}>
                  {t.amount > 0 ? "+" : ""}
                  {formatCents(Math.abs(t.amount))}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {s.byTransaction.length > MAX_TRANSACTIONS && (
          <Link href={listHref} className="block px-5 py-3 border-t border-border text-[13.5px] font-medium text-brand hover:bg-sunken">
            See all {s.count} transactions
          </Link>
        )}
      </Card>
    </div>
  );
}
