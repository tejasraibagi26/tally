import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

/**
 * The goal view is what every account gets, unless it chose the classic
 * Overview in Settings → Display (users.classic_overview_at, migration 0046).
 *
 * Unlike the retired /new pilot, it is not a second app: there is no separate
 * route tree and no shell of its own. It changes what /overview and
 * /budgets render, and adds data-skin="quiet" to <html> for the quieter
 * styling in globals.css. Every other page is untouched either way.
 */
export async function prefersGoalView(userId: string): Promise<boolean> {
  const [row] = await db.select({ at: schema.users.classicOverviewAt }).from(schema.users).where(eq(schema.users.id, userId)).limit(1);
  return row?.at == null;
}

/** Back to the goal view (clearing the column) or to the classic pages (stamping now). */
export async function setGoalView(userId: string, on: boolean): Promise<void> {
  await db.update(schema.users).set({ classicOverviewAt: on ? null : new Date() }).where(eq(schema.users.id, userId));
}
