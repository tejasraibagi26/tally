import { route } from "@/lib/log";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { verifyPasswordResetToken } from "@/lib/passwordReset";
import { attemptKey, clearFailures } from "@/lib/rateLimit";

const bodySchema = z.object({ token: z.string().min(1), newPassword: z.string().min(8).max(200) });
const EXPIRED = "This link has expired or was already used. Ask for a new one.";

// The form on app/reset-password (public in middleware.ts; the signed token
// is the auth). Ends every session, like changing the password in Settings.
async function POST_handler(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Use at least 8 characters." }, { status: 400 });
  const claims = await verifyPasswordResetToken(parsed.data.token);
  if (!claims) return NextResponse.json({ error: EXPIRED }, { status: 400 });

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
  // Single use: matching on the version the link was made for, and bumping
  // it, means two tries with one link can't both succeed.
  const [user] = await db
    .update(schema.users)
    .set({ passwordHash, sessionVersion: sql`${schema.users.sessionVersion} + 1` })
    .where(and(eq(schema.users.id, claims.userId), eq(schema.users.sessionVersion, claims.sessionVersion)))
    .returning({ id: schema.users.id, email: schema.users.email });
  if (!user) return NextResponse.json({ error: EXPIRED }, { status: 400 });

  await db
    .update(schema.mobileRefreshTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(schema.mobileRefreshTokens.userId, user.id), isNull(schema.mobileRefreshTokens.revokedAt)));
  // Whoever forgot it may have used up their sign-in tries first.
  await clearFailures(attemptKey("email", user.email));
  return NextResponse.json({ ok: true });
}

export const POST = route(POST_handler);
