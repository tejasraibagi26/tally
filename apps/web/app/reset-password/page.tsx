import type { Metadata } from "next";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { verifyPasswordResetToken } from "@/lib/passwordReset";
import { AccountNotice, NoticeText } from "@/components/AccountNotice";
import { ForgotPasswordForm, NewPasswordForm } from "@/components/login/ResetPasswordForms";

// The link in the email carries the token: keep it out of Referer headers.
export const metadata: Metadata = { title: "Reset your password · Tally", referrer: "no-referrer" };

/** "Forgot your password?" from web's and mobile's sign-in; with ?token=, where the emailed link lands (lib/passwordReset.ts). */
export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const claims = token ? await verifyPasswordResetToken(token) : null;
  const [user] = claims
    ? await db
        .select({ id: schema.users.id })
        .from(schema.users)
        .where(and(eq(schema.users.id, claims.userId), eq(schema.users.sessionVersion, claims.sessionVersion)))
        .limit(1)
    : [];

  if (token && user) {
    return (
      <AccountNotice title="Choose a new password">
        <NewPasswordForm token={token} />
      </AccountNotice>
    );
  }
  return (
    <AccountNotice title={token ? "This link has expired" : "Reset your password"}>
      <NoticeText>
        {token ? "Reset links work once, for 30 minutes. Enter your email for a new one." : "Enter the email you sign in with and we'll send a link to choose a new password."}
      </NoticeText>
      <ForgotPasswordForm />
    </AccountNotice>
  );
}
