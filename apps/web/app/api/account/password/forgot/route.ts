import { log, route } from "@/lib/log";
import { NextResponse, after } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { DEMO_EMAIL } from "@/lib/demo";
import { sendPasswordResetEmail } from "@/lib/passwordReset";
import { RATE_LIMITED_MESSAGE, attemptKey, clientIp, isRateLimited, recordFailure } from "@/lib/rateLimit";

const bodySchema = z.object({ email: z.string().trim().toLowerCase().email().max(254) });

/**
 * "Forgot your password?" (public in middleware.ts). Always answers the same
 * way, and sends the email after answering, so neither the reply nor its
 * timing says whether an address has an account. Every request counts
 * against its own limits -- never the sign-in ones, or asking for links
 * could lock someone out.
 */
async function POST_handler(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Enter your email address." }, { status: 400 });
  const { email } = parsed.data;
  const appUrl = process.env.APP_URL;
  if (!appUrl) return NextResponse.json({ error: "APP_URL not configured" }, { status: 500 });

  const ip = clientIp(req);
  const keys = [attemptKey("reset", email), ...(ip ? [attemptKey("reset_ip", ip)] : [])];
  if (await isRateLimited(keys)) return NextResponse.json({ error: RATE_LIMITED_MESSAGE }, { status: 429 });
  await recordFailure(keys);

  after(async () => {
    try {
      const [user] = await db
        .select({ id: schema.users.id, email: schema.users.email, sessionVersion: schema.users.sessionVersion })
        .from(schema.users)
        .where(eq(schema.users.email, email))
        .limit(1);
      if (!user || user.email === DEMO_EMAIL) return;
      await sendPasswordResetEmail({ appUrl, userId: user.id, email: user.email, sessionVersion: user.sessionVersion });
    } catch (err) {
      log.error("password reset email failed", err);
    }
  });
  return NextResponse.json({ ok: true });
}

export const POST = route(POST_handler);
