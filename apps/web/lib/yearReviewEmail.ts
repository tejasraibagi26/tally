import { unsubscribeToken } from "./emailUnsubscribe";
import { openLinkPath } from "@tally/core/appLinks";
import { formatCents, formatPercent } from "@tally/core/money";
import { latestCompleteYear, type YearReview } from "@tally/core/yearReview";

/**
 * "Your 2026, tallied": one email on January 1, the day the year in review
 * appears in the app, with its headlines and a link to the rest. Sent by
 * lib/sendYearReview.ts.
 */

/** The finished year whose email goes out on `today`: January 1 only, else null. */
export function yearReviewEmailDue(today: string): number | null {
  return today.endsWith("-01-01") ? latestCompleteYear(today) : null;
}

/**
 * Sent emails are recorded in monthly_recaps under Dec 31. Monthly recaps
 * are always filed under the 1st, so the two never meet.
 */
export function yearReviewSentKey(year: number): string {
  return `${year}-12-31`;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const FONT = "Figtree,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif";
const DISPLAY = "'Bricolage Grotesque',Figtree,-apple-system,Segoe UI,Helvetica,Arial,sans-serif";

/** "You passed your $45,000.00 goal." for a goal that ended with the year. */
export function yearGoalLine(targetCents: number | null, netWorthEnd: number | null): string | null {
  if (targetCents == null || netWorthEnd == null) return null;
  return netWorthEnd >= targetCents
    ? `You passed your ${formatCents(targetCents)} goal.`
    : `You finished ${formatCents(targetCents - netWorthEnd)} short of your ${formatCents(targetCents)} goal.`;
}

/** Same calm card as the alert emails (lib/alerts/email.ts): inline styles only, every text pair AA. */
export function yearReviewEmailHtml(r: YearReview, opts: { name: string | null; goalTarget: number | null; appUrl: string; userId: string }): string {
  const kept = r.saved >= 0;
  const lead = kept
    ? `You kept <strong>${formatCents(r.saved)}</strong> of what came in${r.savingsRate != null ? `, ${formatPercent(r.savingsRate)} of your income` : ""}.`
    : `You spent <strong>${formatCents(-r.saved)}</strong> more than came in.`;
  const nw = r.netWorth;
  const since = nw && (nw.fromJan1 ? "over the year" : `since ${new Date(`${nw.startDate}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}`);
  const goal = yearGoalLine(opts.goalTarget, nw?.now ?? null);
  const top = r.topCategories[0];
  const rows: [string, string][] = [
    ["Came in", formatCents(r.income)],
    ["Went out", formatCents(r.spend)],
    ...(top ? ([["Most went to", `${esc(top.label)}, ${formatCents(top.total)}`]] as [string, string][]) : []),
    ...(r.biggestMonth ? ([["Biggest month", `${r.biggestMonth.label}, ${formatCents(r.biggestMonth.spend)}`]] as [string, string][]) : []),
  ];
  const open = `${opts.appUrl}${openLinkPath(`/year-in-review?year=${r.year}`)}`;
  const unsub = `${opts.appUrl}/unsubscribe?uid=${opts.userId}&token=${unsubscribeToken(opts.userId)}`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,800&family=Figtree:wght@400;600;700;800&display=swap" rel="stylesheet"></head>
<body style="margin:0;background:#F6F4F0;font-family:${FONT};color:#1D1B2F;">
<div style="display:none;max-height:0;overflow:hidden;">Your ${r.year} in review is ready.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F6F4F0;padding:32px 16px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">
<tr><td style="padding:0 4px 18px;"><span style="display:inline-block;background:#5B3BF5;color:#FFFFFF;border-radius:8px;padding:3px 12px;font-family:${DISPLAY};font-size:20px;font-weight:800;letter-spacing:-0.5px;">tally</span></td></tr>
<tr><td style="background:#FFFFFF;border:1px solid #E7E2D9;border-radius:12px;padding:28px;">
<div style="font-family:${DISPLAY};font-size:38px;font-weight:800;line-height:1.05;letter-spacing:-1.1px;margin-bottom:12px;">Your ${r.year}, tallied.</div>
<div style="font-size:16px;line-height:1.55;margin-bottom:20px;">Happy new year${opts.name ? `, ${esc(opts.name)}` : ""}! ${lead}</div>
${
  nw
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:12px;"><tr><td style="background:#5B3BF5;border-radius:12px;padding:20px 22px;">
<div style="font-size:14px;font-weight:700;color:#E6E0FF;">Net worth at the end of ${r.year}</div>
<div style="font-family:${DISPLAY};font-size:36px;font-weight:800;line-height:1.15;letter-spacing:-1px;color:#FFFFFF;">${formatCents(nw.now)}</div>
<div style="font-size:15px;line-height:1.5;color:#FFFFFF;">${nw.change >= 0 ? "Up" : "Down"} ${formatCents(Math.abs(nw.change))} ${since}.${goal ? `<br><strong>${goal}</strong>` : ""}</div>
</td></tr></table>`
    : ""
}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom:22px;">
${rows.map(([k, v], i) => `<tr><td style="padding:12px 0;font-size:15px;color:#4A4760;${i ? "border-top:1px solid #E7E2D9;" : ""}">${k}</td><td align="right" style="padding:12px 0;font-size:15px;font-weight:700;${i ? "border-top:1px solid #E7E2D9;" : ""}">${v}</td></tr>`).join("\n")}
</table>
<a href="${esc(open)}" style="display:inline-block;background:#5B3BF5;color:#FFFFFF;text-decoration:none;font-size:15px;font-weight:800;padding:12px 24px;border-radius:999px;">See your ${r.year} in review</a>
</td></tr>
<tr><td style="padding:18px 4px;font-size:12.5px;line-height:1.6;color:#4A4760;">
Once a year, with your recap emails. Late December charges can still come in and move these numbers a little.<br>
<a href="${esc(`${opts.appUrl}/settings/notifications`)}" style="color:#4A4760;">Change email settings</a> · <a href="${esc(unsub)}" style="color:#4A4760;">Turn off recap emails</a>
</td></tr></table></td></tr></table></body></html>`;
}
