import Link from "next/link";
import { Plus } from "lucide-react";
import { SOURCE_URL } from "@/lib/source";

const linkClass = "text-brand underline underline-offset-2";

const QUESTIONS: { q: string; a: React.ReactNode }[] = [
  {
    q: "What does it cost?",
    a: "Tally is free to run for yourself. You pay for your own hosting, which for one household can fit the free plans of Vercel, Neon and Upstash, and for Plaid, which bills you directly for the accounts you connect. Check Plaid's current pricing before you start.",
  },
  {
    q: "What does Plaid see?",
    a: "Plaid makes the connection to your bank, so it handles the sign-in and sees the accounts you connect. Your own server then fetches the data from Plaid and keeps it in your own database.",
  },
  {
    q: "Can Tally move my money?",
    a: "No. It reads balances, transactions, holdings, and card and loan details. It has no way to make a payment or a transfer.",
  },
  {
    q: "Who can see my data?",
    a: (
      <>
        Whoever runs the server, so if you host it, that&apos;s you. Bank access tokens are encrypted with AES-256, and nothing is sold or used for ads. The{" "}
        <Link href="/privacy" className={linkClass}>
          privacy page
        </Link>{" "}
        lists everything an instance stores.
      </>
    ),
  },
  {
    q: "Is the code open?",
    a: (
      <>
        You can read all of it{" "}
        <a href={SOURCE_URL} className={linkClass} target="_blank" rel="noreferrer">
          on GitHub
        </a>
        . It&apos;s under the Functional Source License: run it and change it as you like, but don&apos;t sell it as a competing product. Each version becomes Apache 2.0 after two years.
      </>
    ),
  },
  {
    q: "Can I get an account on this site?",
    a: (
      <>
        This instance is invite-only. You can{" "}
        <Link href="/docs" className={linkClass}>
          run your own copy
        </Link>{" "}
        instead.
      </>
    ),
  },
];

/** Plain <details>, so it opens without JavaScript. */
export function Faq() {
  return (
    <div className="border-t border-border">
      {QUESTIONS.map(({ q, a }) => (
        <details key={q} className="group border-b border-border">
          <summary className="flex items-center justify-between gap-4 py-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden text-[17px] font-semibold text-text">
            {q}
            <Plus size={18} strokeWidth={2} aria-hidden className="flex-none text-text-3 transition-transform group-open:rotate-45 motion-reduce:transition-none" />
          </summary>
          <p className="pb-6 -mt-1 max-w-2xl text-[15px] text-text-2 leading-relaxed">{a}</p>
        </details>
      ))}
    </div>
  );
}
