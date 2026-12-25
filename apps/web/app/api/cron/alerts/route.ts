import { log } from "@/lib/log";
import { route } from "@/lib/log";
import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import { isAuthorizedCronRequest } from "@/lib/cronAuth";
import { evaluateUserSweep } from "@/lib/alerts/evaluate";
import { flushPendingAlerts } from "@/lib/alerts/engine";
import { sendDueYearReviews } from "@/lib/sendYearReview";

export const maxDuration = 300;

// Daily (vercel.json: 13:00 UTC, ≈9 AM Eastern), ALERTS.md §3: a sweep per
// user for connections, budget steps reached outside a sync (manual entries,
// Shortcuts, recategorizing) and subscription changes; then retries alert
// emails that failed in the last 36 hours. On January 1 it also
// sends the year in review (lib/sendYearReview.ts), once per person.
async function GET_handler(req: Request) {
  if (!isAuthorizedCronRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const users = await db.select({ id: schema.users.id }).from(schema.users);
  let swept = 0;
  for (const u of users) {
    try {
      swept += await evaluateUserSweep(u.id);
    } catch (err) {
      log.error(`Cron alerts: sweep failed for user ${u.id}`, err);
    }
  }

  let flushed = 0;
  try {
    flushed = await flushPendingAlerts();
  } catch (err) {
    log.error("Cron alerts: flush failed", err);
  }

  let yearReviews = 0;
  try {
    if (process.env.APP_URL) yearReviews = await sendDueYearReviews(process.env.APP_URL);
  } catch (err) {
    log.error("Cron alerts: year in review emails failed", err);
  }

  return NextResponse.json({ ok: true, users: users.length, swept, flushed, yearReviews });
}

export const GET = route(GET_handler);
