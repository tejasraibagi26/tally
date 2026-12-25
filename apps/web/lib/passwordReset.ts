import { SignJWT, jwtVerify } from "jose";
import { accountEmailHtml } from "./emailChange";
import { sendEmail } from "./emailService";

/**
 * "Forgot your password?": a link to the account's own address, where a new
 * password is chosen (app/reset-password). The link is a short-lived JWT
 * naming the user and their session version. Setting any password bumps
 * that version, so a link works once and dies if the password changes some
 * other way; nothing is stored.
 */

const TTL_SECONDS = 30 * 60;
const AUDIENCE = "tally:password-reset";

function key(): Uint8Array {
  const s = process.env.AUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET is not set");
  return new TextEncoder().encode(s);
}

export async function passwordResetToken(userId: string, sessionVersion: number): Promise<string> {
  return new SignJWT({ v: sessionVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${TTL_SECONDS}s`)
    .sign(key());
}

export async function verifyPasswordResetToken(token: string): Promise<{ userId: string; sessionVersion: number } | null> {
  try {
    const { payload } = await jwtVerify(token, key(), { audience: AUDIENCE, algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || typeof payload.v !== "number") return null;
    return { userId: payload.sub, sessionVersion: payload.v };
  } catch {
    return null;
  }
}

export async function sendPasswordResetEmail(opts: { appUrl: string; userId: string; email: string; sessionVersion: number }): Promise<void> {
  const token = await passwordResetToken(opts.userId, opts.sessionVersion);
  await sendEmail({
    to: opts.email,
    subject: "Tally · Choose a new password",
    html: accountEmailHtml({
      preheader: "Your link to choose a new Tally password.",
      title: "Choose a new password",
      body: "Someone asked to reset the password on your Tally account. Choose a new one and every device is signed out, so you'll sign in again on each.",
      why: "The link works once, for 30 minutes. If this wasn't you, ignore this email and your password stays the same.",
      cta: { label: "Choose a new password", href: `${opts.appUrl}/reset-password?token=${encodeURIComponent(token)}` },
      footer: "You're getting this because it's the sign-in email on your Tally account. Account security emails can't be turned off.",
    }),
  });
}
