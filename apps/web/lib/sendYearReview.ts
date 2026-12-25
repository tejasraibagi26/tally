import { and, desc, eq, gte, isNull, lte } from "drizzle-orm";
import { db, schema } from "@/db";
import { DEMO_EMAIL } from "@/lib/demo";
import { sendEmail } from "@/lib/emailService";
import { log } from "@/lib/log";
import { todayFor } from "@/lib/userTimezone";
import { yearReviewFor } from "@/lib/yearReview";
import { yearReviewEmailDue, yearReviewEmailHtml, yearReviewSentKey } from "@/lib/yearReviewEmail";

/**
 * Sends one person's year in review on January 1 (their timezone), at most
 * once ever. The unique monthly_recaps row is claimed before sending, so a
 * cron delivered twice, or two runs at once, can't send a second. A send
 * that fails keeps the claim -- it may have gone out -- and isn't retried;
 * the review is in the app either way.
 */
async function sendYearReviewIfDue(user: { id: string; email: string; name: string | null }, appUrl: string): Promise<boolean> {
  const year = yearReviewEmailDue(await todayFor(user.id));
  if (year == null) return false;

  const month = yearReviewSentKey(year);
  const r = await yearReviewFor(user.id, year);
  if (r.income === 0 && r.spend === 0) return false;
  const [goal] = await db
    .select({ target: schema.goals.targetCents })
    .from(schema.goals)
    .where(and(eq(schema.goals.userId, user.id), isNull(schema.goals.archivedAt), gte(schema.goals.deadline, `${year}-12-01`), lte(schema.goals.deadline, month)))
    .orderBy(desc(schema.goals.deadline))
    .limit(1);
  const html = yearReviewEmailHtml(r, { name: user.name, goalTarget: goal?.target ?? null, appUrl, userId: user.id });

  const claimed = await db
    .insert(schema.monthlyRecaps)
    .values({ userId: user.id, month, sentAt: new Date() })
    .onConflictDoNothing({ target: [schema.monthlyRecaps.userId, schema.monthlyRecaps.month] })
    .returning({ id: schema.monthlyRecaps.id });
  if (claimed.length === 0) return false;

  await sendEmail({ to: user.email, subject: `Your ${year}, tallied`, html });
  return true;
}

/** Everyone who gets recap emails (daily cron; does nothing except on January 1). One failure doesn't stop the rest. */
export async function sendDueYearReviews(appUrl: string): Promise<number> {
  const users = await db
    .select({ id: schema.users.id, email: schema.users.email, name: schema.users.name })
    .from(schema.users)
    .where(eq(schema.users.recapsEnabled, true));
  let sent = 0;
  for (const user of users) {
    if (user.email === DEMO_EMAIL) continue;
    try {
      if (await sendYearReviewIfDue(user, appUrl)) sent++;
    } catch (err) {
      log.error(`Year in review email failed for user ${user.id}`, err);
    }
  }
  return sent;
}
