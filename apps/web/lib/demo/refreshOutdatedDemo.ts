import { and, eq, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { DEMO_EMAIL } from "@/lib/demo";
import { resetDemo } from "@/lib/demo/resetDemo";
import { log } from "@/lib/log";

/**
 * Rebuilds a demo seeded before goal view became its default look, on the
 * first visit rather than at the next nightly reset. The seeder always turns
 * goal view on, so a demo without it is an old one.
 *
 * The update is the lock: only the request that flips goal_view_at goes on to
 * reset, so visitors arriving together can't run it twice, and it never runs
 * again. If the reset fails, the nightly one tries again.
 */
export async function refreshOutdatedDemo(): Promise<void> {
  const claimed = await db
    .update(schema.users)
    .set({ goalViewAt: new Date() })
    .where(and(eq(schema.users.email, DEMO_EMAIL), isNull(schema.users.goalViewAt)))
    .returning({ id: schema.users.id });
  if (claimed.length === 0) return;
  await resetDemo().catch((err) => log.error("Demo refresh on visit failed", err));
}
