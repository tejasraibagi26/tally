"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { InlineError } from "@/components/ui/InlineError";
import { NoticeText } from "@/components/AccountNotice";

const FIELD = "h-11 w-full rounded-control border border-border-strong bg-surface px-3 text-[15px] text-text focus:outline-none focus:ring-2 focus:ring-info";

async function post(url: string, body: unknown): Promise<string | null> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (res.ok) return null;
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    return data?.error ?? "Something went wrong. Try again.";
  } catch {
    return "Couldn't reach Tally. Check your connection and try again.";
  }
}

function SignInLink({ children }: { children: ReactNode }) {
  return (
    <Link href="/login" className="text-[15px] font-medium text-brand hover:underline">
      {children}
    </Link>
  );
}

/** Asks for the email. Says the same thing whether or not it has an account. */
export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const failed = await post("/api/account/password/forgot", { email });
    setBusy(false);
    if (failed) setError(failed);
    else setSent(true);
  }

  if (sent) {
    return (
      <div role="status" className="flex flex-col gap-4">
        <NoticeText>
          If <strong className="text-text">{email}</strong> has a Tally account, a link is on its way. It works for 30 minutes.
        </NoticeText>
        <SignInLink>Back to sign in</SignInLink>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4 text-left">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-text-2">Email</span>
        <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={FIELD} />
      </label>
      {error && <InlineError>{error}</InlineError>}
      <Button type="submit" size="lg" loading={busy} className="w-full">
        Send the link
      </Button>
      <span className="text-center">
        <SignInLink>Back to sign in</SignInLink>
      </span>
    </form>
  );
}

export function NewPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password.length < 8) return setError("Use at least 8 characters.");
    setBusy(true);
    setError(null);
    const failed = await post("/api/account/password/reset", { token, newPassword: password });
    setBusy(false);
    if (failed) setError(failed);
    else setDone(true);
  }

  if (done) {
    return (
      <div role="status" className="flex flex-col gap-4">
        <NoticeText>Your password is changed and every device was signed out. Sign in with the new one.</NoticeText>
        <SignInLink>Sign in</SignInLink>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-4 text-left">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-text-2">New password, at least 8 characters</span>
        <span className="relative block">
          <input type={show ? "text" : "password"} required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${FIELD} pr-16`} />
          <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} className="absolute inset-y-0 right-0 px-3 text-sm font-medium text-brand">
            {show ? "Hide" : "Show"}
          </button>
        </span>
      </label>
      {error && <InlineError>{error}</InlineError>}
      <Button type="submit" size="lg" loading={busy} className="w-full">
        Save new password
      </Button>
    </form>
  );
}
